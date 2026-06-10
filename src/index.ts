import Fastify from 'fastify';
import { config } from './config';
import { initDatabase } from './db/connection';
import { initRedis } from './redis/client';
import { registerAuth } from './middleware/auth';
import { registerAuthRoutes } from './routes/auth';
import { registerSessionRoutes } from './routes/session';
import { registerBillingRoutes } from './routes/billing';
import { SessionManager } from './services/session-manager';
import { db } from './db/connection';
import { redisClient } from './redis/client';

async function start() {
  const app = Fastify({ logger: true });

  try {
    // Register CORS
    await app.register(require('@fastify/cors'));
    await registerAuth(app);

    await initDatabase();
    await initRedis();

    await registerAuthRoutes(app, db);
    await registerSessionRoutes(app);
    await registerBillingRoutes(app, db);

    app.get('/health', async () => ({ status: 'ok' }));

    // Background cleanup a cada minuto
    setInterval(async () => {
      const mgr = new SessionManager(db, redisClient as any);
      await mgr.cleanupInactive().catch(console.error);
    }, 60 * 1000);

    await app.listen({ port: config.PORT, host: '0.0.0.0' });
    console.log(`✓ Server running on port ${config.PORT}`);
  } catch (error) {
    console.error('Start failed:', error);
    process.exit(1);
  }
}

start();
