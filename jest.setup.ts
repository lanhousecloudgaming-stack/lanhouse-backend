import { db } from './src/db/connection';

// Set up test database before all tests
beforeAll(async () => {
  try {
    // Check if database is accessible
    await db.raw('SELECT 1');
    console.log('✓ Test database connected');

    // Clear users table before tests
    await db('users').del();
  } catch (error) {
    console.error('✗ Test database setup failed:', error);
    throw error;
  }
});

// Clean up after each test
afterEach(async () => {
  try {
    // Clear users table after each test to ensure isolation
    await db('users').del();
  } catch (error) {
    console.error('Warning: Failed to clean up test data:', error);
  }
});

// Close database connection after all tests
afterAll(async () => {
  try {
    await db.destroy();
  } catch (error) {
    console.error('Warning: Failed to close database connection:', error);
  }
});
