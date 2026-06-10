import { createClient } from 'redis';
import { config } from '../config';
import { CachedSession } from '../types';

const client = createClient({ url: config.REDIS_URL });

client.on('error', (err) => console.error('Redis Error', err));
client.on('connect', () => console.log('✓ Redis connected'));

export async function initRedis() {
  await client.connect();
}

export async function cacheSession(sessionId: string, session: CachedSession) {
  await client.setEx(`session:${sessionId}`, 3600, JSON.stringify(session));
}

export async function getCachedSession(sessionId: string): Promise<CachedSession | null> {
  const data = await client.get(`session:${sessionId}`);
  return data ? JSON.parse(data) : null;
}

export async function deleteSession(sessionId: string) {
  await client.del(`session:${sessionId}`);
}

export { client as redisClient };
