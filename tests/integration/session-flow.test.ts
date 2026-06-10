import { SessionManager } from '../../src/services/session-manager';
import { db } from '../../src/db/connection';
import { redisClient } from '../../src/redis/client';

describe('Session Flow', () => {
  let mgr: SessionManager;

  beforeAll(() => {
    mgr = new SessionManager(db, redisClient as any);
  });

  it('should create and manage session lifecycle', async () => {
    const session = await mgr.createSession({
      userId: 'user-1',
      gameId: 'fifa-2024',
      platformId: 'steam',
      tier: 'pro',
    });

    expect(session.status).toBe('creating');

    await mgr.recordActivity(session.id);
    const cached = await mgr.getCached(session.id);
    expect(cached?.lastActivityAt).toBeGreaterThan(0);

    await mgr.endSession(session.id);
    const ended = await mgr.getSession(session.id);
    expect(ended?.status).toBe('terminated');
  });
});
