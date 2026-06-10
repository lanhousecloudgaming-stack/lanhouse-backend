import { Knex } from 'knex';
import { RedisClientType } from 'redis';
import { Session, CachedSession, InstanceTier } from '../types';
import { provisionInstance, getInstanceStatus, terminateInstance } from '../aws/ec2';

export class SessionManager {
  constructor(private db: Knex, private redis: RedisClientType) {}

  async createSession(input: {
    userId: string;
    gameId: string;
    platformId: 'steam' | 'epic' | 'battlenet';
    tier: InstanceTier;
  }): Promise<Session> {
    const id = crypto.randomUUID();

    const [session] = await this.db('sessions')
      .insert({ id, user_id: input.userId, game_id: input.gameId, platform_id: input.platformId, status: 'creating' })
      .returning('*');

    const cached: CachedSession = {
      userId: input.userId,
      gameId: input.gameId,
      platformId: input.platformId,
      instanceId: null,
      instanceIp: null,
      status: 'creating',
      lastActivityAt: Date.now(),
      createdAt: Date.now(),
    };

    await this.redis.setEx(`session:${id}`, 3600, JSON.stringify(cached));

    this.provisionInBackground(id, input.tier).catch((err) => {
      console.error(`Provision failed for ${id}:`, err);
      this.setError(id);
    });

    return session;
  }

  async getSession(id: string): Promise<Session | null> {
    return this.db('sessions').where({ id }).first();
  }

  async getCached(id: string): Promise<CachedSession | null> {
    const data = await this.redis.get(`session:${id}`);
    return data ? JSON.parse(data) : null;
  }

  async recordActivity(id: string) {
    const cached = await this.getCached(id);
    if (!cached) return;
    cached.lastActivityAt = Date.now();
    await this.redis.setEx(`session:${id}`, 3600, JSON.stringify(cached));
  }

  async endSession(id: string) {
    const session = await this.getSession(id);
    if (!session) return;

    if (session.instance_id) {
      try {
        await terminateInstance(session.instance_id);
      } catch (err) {
        console.error('Terminate failed:', err);
      }
    }

    const now = new Date();
    const duration = Math.floor((now.getTime() - session.started_at.getTime()) / 60000);

    await this.db('sessions').where({ id }).update({
      status: 'terminated',
      ended_at: now,
      duration_minutes: duration,
    });

    await this.redis.del(`session:${id}`);
  }

  async cleanupInactive() {
    const keys = await this.redis.keys('session:*');
    const now = Date.now();

    for (const key of keys) {
      const data = await this.redis.get(key);
      if (!data) continue;

      const session = JSON.parse(data) as CachedSession;
      if (now - session.lastActivityAt > 10 * 60 * 1000 && session.status === 'active') {
        await this.endSession(key.replace('session:', ''));
      }
    }
  }

  private async provisionInBackground(id: string, tier: InstanceTier) {
    try {
      const result = await provisionInstance(tier);
      const maxWait = 10 * 60 * 1000;
      const start = Date.now();

      while (Date.now() - start < maxWait) {
        const info = await getInstanceStatus(result.instanceId);
        if (info.status === 'running' && info.publicIp) {
          await this.db('sessions').where({ id }).update({
            status: 'ready',
            instance_id: result.instanceId,
            instance_ip: info.publicIp,
          });

          const cached = await this.getCached(id);
          if (cached) {
            cached.status = 'ready';
            cached.instanceId = result.instanceId;
            cached.instanceIp = info.publicIp;
            await this.redis.setEx(`session:${id}`, 3600, JSON.stringify(cached));
          }
          return;
        }

        await new Promise((r) => setTimeout(r, 5000));
      }

      throw new Error('Timeout waiting for instance');
    } catch (error) {
      await this.setError(id);
    }
  }

  private async setError(id: string) {
    await this.db('sessions').where({ id }).update({ status: 'error' });
  }
}
