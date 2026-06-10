import { AuthService } from '../../src/services/auth-service';
import { UserRepository } from '../../src/repositories/user-repository';
import { config } from '../../src/config';
import bcrypt from 'bcrypt';

// Mock UserRepository
jest.mock('../../src/repositories/user-repository');
jest.mock('bcrypt');

describe('AuthService', () => {
  let service: AuthService;
  let mockRepo: jest.Mocked<UserRepository>;

  beforeEach(() => {
    mockRepo = {
      create: jest.fn(),
      findByEmail: jest.fn(),
      getById: jest.fn(),
    } as any;

    // Mock bcrypt functions
    (bcrypt.hash as jest.Mock).mockResolvedValue('$2b$10$hashedpassword');
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);

    service = new AuthService(mockRepo);
  });

  describe('register', () => {
    it('creates user and returns token', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'test@example.com',
        password_hash: '$2b$...',
        subscription_plan: 'pro' as const,
        created_at: new Date(),
      };

      mockRepo.create.mockResolvedValue(mockUser);

      const result = await service.register({
        email: 'test@example.com',
        password: 'password123',
        subscriptionPlan: 'pro',
      });

      expect(result.userId).toBe('user-123');
      expect(result.token).toBeDefined();
      expect(mockRepo.create).toHaveBeenCalled();
    });

    it('rejects duplicate email', async () => {
      mockRepo.create.mockRejectedValue(new Error('unique violation'));

      await expect(
        service.register({
          email: 'test@example.com',
          password: 'password123',
          subscriptionPlan: 'pro',
        })
      ).rejects.toThrow('Email already registered');
    });
  });

  describe('login', () => {
    it('returns token for valid credentials', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'test@example.com',
        password_hash: '$2b$12$xxx', // bcrypt hash of 'password123'
        subscription_plan: 'pro' as const,
        created_at: new Date(),
      };

      mockRepo.findByEmail.mockResolvedValue(mockUser);

      const result = await service.login({
        email: 'test@example.com',
        password: 'password123',
      });

      expect(result.userId).toBe('user-123');
      expect(result.token).toBeDefined();
    });

    it('rejects invalid email', async () => {
      mockRepo.findByEmail.mockResolvedValue(null);

      await expect(
        service.login({
          email: 'notfound@example.com',
          password: 'password123',
        })
      ).rejects.toThrow('Invalid email or password');
    });

    it('rejects invalid password', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'test@example.com',
        password_hash: '$2b$12$xxx', // some hash
        subscription_plan: 'pro' as const,
        created_at: new Date(),
      };

      mockRepo.findByEmail.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(
        service.login({
          email: 'test@example.com',
          password: 'wrongpassword',
        })
      ).rejects.toThrow('Invalid email or password');
    });
  });

  describe('verifyToken', () => {
    it('decodes valid JWT and returns userId', async () => {
      const token = await service.generateToken('user-123');
      const userId = service.verifyToken(token);
      expect(userId).toBe('user-123');
    });

    it('throws on invalid token', () => {
      expect(() => service.verifyToken('invalid.token.here')).toThrow();
    });
  });
});
