import { AuthService } from '../../src/services/auth-service';
import { UserRepository } from '../../src/repositories/user-repository';
import { db } from '../../src/db/connection';

describe('Auth Flow', () => {
  let authService: AuthService;
  let userRepo: UserRepository;

  beforeAll(() => {
    userRepo = new UserRepository(db);
    authService = new AuthService(userRepo);
  });

  describe('POST /auth/register', () => {
    it('should create user and return token (201)', async () => {
      const result = await authService.register({
        email: 'test1-newuser@example.com',
        password: 'password123',
        subscriptionPlan: 'pro',
      });

      expect(result).toHaveProperty('userId');
      expect(result).toHaveProperty('token');
      expect(typeof result.userId).toBe('string');
      expect(typeof result.token).toBe('string');
      expect(result.token.length).toBeGreaterThan(0);
    });

    it('should reject duplicate email (409)', async () => {
      const testEmail = 'test2-duplicate@example.com';

      // First registration
      await authService.register({
        email: testEmail,
        password: 'password123',
        subscriptionPlan: 'pro',
      });

      // Second registration with same email should fail
      await expect(
        authService.register({
          email: testEmail,
          password: 'differentpassword',
          subscriptionPlan: 'ultra',
        })
      ).rejects.toThrow('Email already registered');
    });

    it('should validate email format (400)', async () => {
      await expect(
        authService.register({
          email: 'notanemail',
          password: 'password123',
          subscriptionPlan: 'pro',
        })
      ).rejects.toThrow('Invalid email format');
    });

    it('should validate password length min 8 (400)', async () => {
      await expect(
        authService.register({
          email: 'test3-user@example.com',
          password: 'short',
          subscriptionPlan: 'pro',
        })
      ).rejects.toThrow('Password must be at least 8 characters');
    });
  });

  describe('POST /auth/login', () => {
    it('should return token for valid credentials (200)', async () => {
      const testEmail = 'test4-validuser@example.com';
      const testPassword = 'password123';

      // Create a test user
      await authService.register({
        email: testEmail,
        password: testPassword,
        subscriptionPlan: 'pro',
      });

      // Login with valid credentials
      const result = await authService.login({
        email: testEmail,
        password: testPassword,
      });

      expect(result).toHaveProperty('userId');
      expect(result).toHaveProperty('token');
      expect(typeof result.userId).toBe('string');
      expect(typeof result.token).toBe('string');
    });

    it('should reject invalid password (401)', async () => {
      const testEmail = 'test5-invalidpw@example.com';

      // Create a test user
      await authService.register({
        email: testEmail,
        password: 'password123',
        subscriptionPlan: 'pro',
      });

      // Try to login with wrong password
      await expect(
        authService.login({
          email: testEmail,
          password: 'wrongpassword',
        })
      ).rejects.toThrow('Invalid email or password');
    });

    it('should reject unknown email (401)', async () => {
      await expect(
        authService.login({
          email: 'test6-nonexistent@example.com',
          password: 'password123',
        })
      ).rejects.toThrow('Invalid email or password');
    });
  });
});
