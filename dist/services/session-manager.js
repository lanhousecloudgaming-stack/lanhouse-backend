"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SessionManager = void 0;
const ec2_1 = require("../aws/ec2");
class SessionManager {
    constructor(db, redis) {
        this.db = db;
        this.redis = redis;
    }
    async createSession(input) {
        const id = crypto.randomUUID();
        const [session] = await this.db('sessions')
            .insert({ id, user_id: input.userId, game_id: input.gameId, platform_id: input.platformId, status: 'creating' })
            .returning('*');
        const cached = {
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
    async getSession(id) {
        return this.db('sessions').where({ id }).first();
    }
    async getCached(id) {
        const data = await this.redis.get(`session:${id}`);
        return data ? JSON.parse(data) : null;
    }
    async recordActivity(id) {
        const cached = await this.getCached(id);
        if (!cached)
            return;
        cached.lastActivityAt = Date.now();
        await this.redis.setEx(`session:${id}`, 3600, JSON.stringify(cached));
    }
    async endSession(id) {
        const session = await this.getSession(id);
        if (!session)
            return;
        if (session.instance_id) {
            try {
                await (0, ec2_1.terminateInstance)(session.instance_id);
            }
            catch (err) {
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
            if (!data)
                continue;
            const session = JSON.parse(data);
            if (now - session.lastActivityAt > 10 * 60 * 1000 && session.status === 'active') {
                await this.endSession(key.replace('session:', ''));
            }
        }
    }
    async provisionInBackground(id, tier) {
        try {
            const result = await (0, ec2_1.provisionInstance)(tier);
            const maxWait = 10 * 60 * 1000;
            const start = Date.now();
            while (Date.now() - start < maxWait) {
                const info = await (0, ec2_1.getInstanceStatus)(result.instanceId);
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
        }
        catch (error) {
            await this.setError(id);
        }
    }
    async setError(id) {
        await this.db('sessions').where({ id }).update({ status: 'error' });
    }
}
exports.SessionManager = SessionManager;
