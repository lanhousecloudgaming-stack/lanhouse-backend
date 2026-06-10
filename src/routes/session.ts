import { SessionManager } from '../services/session-manager';
import { db } from '../db/connection';
import { redisClient } from '../redis/client';
import { StartSessionRequest } from '../types';

const manager = new SessionManager(db, redisClient as any);

export async function registerSessionRoutes(app: any) {
  app.post(
    '/session/start',
    { onRequest: [app.authenticate] },
    async (req: any, reply: any) => {
      try {
        const body = req.body as StartSessionRequest;
        const session = await manager.createSession({
          userId: req.user?.sub,
          gameId: body.gameId,
          platformId: body.platformId,
          tier: body.tier,
        });

        reply.code(201).send({
          sessionId: session.id,
          status: session.status,
          estimatedWaitSeconds: 300,
        });
      } catch (error) {
        console.error('Failed to create session:', error);
        reply.code(500).send({ error: 'Failed to create session' });
      }
    }
  );

  app.get(
    '/session/:sessionId',
    { onRequest: [app.authenticate] },
    async (req: any, reply: any) => {
      try {
        const params = req.params as { sessionId: string };
        const session = await manager.getSession(params.sessionId);
        if (!session) {
          return reply.code(404).send({ error: 'Session not found' });
        }

        reply.send({
          sessionId: session.id,
          status: session.status,
          sunshineIp: session.instance_ip,
          sunshinePort: 47989,
          gameName: session.game_id,
          platformId: session.platform_id,
        });
      } catch (error) {
        console.error('Failed to get session:', error);
        reply.code(500).send({ error: 'Failed to get session' });
      }
    }
  );

  app.post(
    '/session/:sessionId/activity',
    { onRequest: [app.authenticate] },
    async (req: any, reply: any) => {
      try {
        const params = req.params as { sessionId: string };
        await manager.recordActivity(params.sessionId);
        reply.send({ ok: true });
      } catch (error) {
        console.error('Failed to record activity:', error);
        reply.code(500).send({ error: 'Failed to record activity' });
      }
    }
  );

  app.post(
    '/session/:sessionId/end',
    { onRequest: [app.authenticate] },
    async (req: any, reply: any) => {
      try {
        const params = req.params as { sessionId: string };
        await manager.endSession(params.sessionId);
        reply.send({ ok: true });
      } catch (error) {
        console.error('Failed to end session:', error);
        reply.code(500).send({ error: 'Failed to end session' });
      }
    }
  );
}
