import knex from 'knex';
import { config } from '../config';

export const db = knex({
  client: 'pg',
  connection: config.DATABASE_URL,
  pool: { min: 2, max: 10 },
});

export async function initDatabase() {
  try {
    await db.raw('SELECT 1');
    console.log('✓ Database connected');
  } catch (error) {
    console.error('✗ Database connection failed:', error);
    throw error;
  }
}
