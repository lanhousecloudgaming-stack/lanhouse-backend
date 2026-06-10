import { UserRepository } from '../../src/repositories/user-repository';
import { User } from '../../src/types';

describe('UserRepository', () => {
  let repo: UserRepository;
  let mockDb: any;
  let users: User[] = [];

  beforeEach(() => {
    users = [];

    // Create a mock database that simulates Knex behavior
    mockDb = jest.fn((tableName: string) => {
      if (tableName === 'users') {
        return {
          insert: jest.fn(function(data: any) {
            return {
              returning: jest.fn(async function() {
                // Check for duplicate email
                if (users.some(u => u.email === data.email)) {
                  throw new Error('Unique violation: duplicate key value violates unique constraint "users_email_key"');
                }

                const user: User = {
                  id: `uuid-${Math.random().toString(36).substr(2, 9)}`,
                  email: data.email,
                  password_hash: data.password_hash,
                  subscription_plan: data.subscription_plan,
                  created_at: new Date(),
                };
                users.push(user);
                return [user];
              }),
            };
          }),
          where: jest.fn(function(condition: any) {
            return {
              first: jest.fn(async function() {
                if ('email' in condition) {
                  return users.find(u => u.email === condition.email) || undefined;
                }
                if ('id' in condition) {
                  return users.find(u => u.id === condition.id) || undefined;
                }
                return undefined;
              }),
            };
          }),
        };
      }
    });

    repo = new UserRepository(mockDb);
  });

  describe('create', () => {
    it('creates new user with email and hashed password', async () => {
      const user = await repo.create({
        email: 'test@example.com',
        passwordHash: 'hashed',
        subscriptionPlan: 'pro',
      });

      expect(user.id).toBeDefined();
      expect(user.email).toBe('test@example.com');
      expect(user.password_hash).toBe('hashed');
      expect(user.subscription_plan).toBe('pro');
    });

    it('rejects duplicate email', async () => {
      await repo.create({
        email: 'test@example.com',
        passwordHash: 'hashed',
        subscriptionPlan: 'pro',
      });

      await expect(
        repo.create({
          email: 'test@example.com',
          passwordHash: 'hashed2',
          subscriptionPlan: 'ultra',
        })
      ).rejects.toThrow();
    });
  });

  describe('findByEmail', () => {
    it('returns user by email', async () => {
      await repo.create({
        email: 'test@example.com',
        passwordHash: 'hashed',
        subscriptionPlan: 'pro',
      });

      const user = await repo.findByEmail('test@example.com');
      expect(user).toBeDefined();
      expect(user?.email).toBe('test@example.com');
    });

    it('returns null if email not found', async () => {
      const user = await repo.findByEmail('notfound@example.com');
      expect(user).toBeNull();
    });
  });

  describe('getById', () => {
    it('returns user by id', async () => {
      const created = await repo.create({
        email: 'test@example.com',
        passwordHash: 'hashed',
        subscriptionPlan: 'pro',
      });

      const user = await repo.getById(created.id);
      expect(user).toBeDefined();
      expect(user?.id).toBe(created.id);
    });

    it('returns null if id not found', async () => {
      const user = await repo.getById('invalid-id');
      expect(user).toBeNull();
    });
  });
});
