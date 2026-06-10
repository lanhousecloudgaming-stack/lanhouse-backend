import { StripeRepository } from '../../src/repositories/stripe-repository';
import Stripe from 'stripe';

jest.mock('stripe');

describe('StripeRepository', () => {
  let repo: StripeRepository;
  let mockStripeInstance: any;

  beforeEach(() => {
    jest.clearAllMocks();
    mockStripeInstance = {
      customers: {
        create: jest.fn(),
        retrieve: jest.fn(),
      },
      subscriptions: {
        create: jest.fn(),
        retrieve: jest.fn(),
        update: jest.fn(),
      },
      invoices: {
        list: jest.fn(),
        retrieveUpcoming: jest.fn(),
      },
      subscriptionItems: {
        createUsageRecord: jest.fn(),
      },
      webhooks: {
        constructEvent: jest.fn(),
      },
    };

    (Stripe as unknown as jest.Mock).mockImplementation(() => mockStripeInstance);
    repo = new StripeRepository('sk_test_mock');
  });

  describe('createCustomer', () => {
    it('creates customer with email and userId metadata', async () => {
      const mockCustomer = {
        id: 'cus_123',
        email: 'test@example.com',
        metadata: { userId: 'user-456' },
      };

      mockStripeInstance.customers.create.mockResolvedValue(mockCustomer);

      const result = await repo.createCustomer('test@example.com', 'user-456');

      expect(result.id).toBe('cus_123');
      expect(result.email).toBe('test@example.com');
    });
  });

  describe('getCustomer', () => {
    it('returns customer by ID', async () => {
      const mockCustomer = {
        id: 'cus_123',
        email: 'test@example.com',
      };

      mockStripeInstance.customers.retrieve.mockResolvedValue(mockCustomer);

      const result = await repo.getCustomer('cus_123');

      expect(result?.id).toBe('cus_123');
    });

    it('returns null if customer not found', async () => {
      const error = new Error('No such customer');
      (error as any).code = 'resource_missing';

      mockStripeInstance.customers.retrieve.mockRejectedValue(error);

      const result = await repo.getCustomer('invalid');

      expect(result).toBeNull();
    });
  });

  describe('createSubscription', () => {
    it('creates subscription for customer', async () => {
      const mockSubscription = {
        id: 'sub_123',
        customer: 'cus_456',
      };

      mockStripeInstance.subscriptions.create.mockResolvedValue(mockSubscription);

      const result = await repo.createSubscription('cus_456', 'price_pro');

      expect(result.id).toBe('sub_123');
    });
  });

  describe('getSubscription', () => {
    it('returns subscription by ID', async () => {
      const mockSubscription = {
        id: 'sub_123',
        status: 'active',
      };

      mockStripeInstance.subscriptions.retrieve.mockResolvedValue(mockSubscription);

      const result = await repo.getSubscription('sub_123');

      expect(result?.id).toBe('sub_123');
    });

    it('returns null if not found', async () => {
      const error = new Error('No such subscription');
      (error as any).code = 'resource_missing';

      mockStripeInstance.subscriptions.retrieve.mockRejectedValue(error);

      const result = await repo.getSubscription('invalid');

      expect(result).toBeNull();
    });
  });

  describe('recordUsage', () => {
    it('records usage for subscription item', async () => {
      const mockUsageRecord = {
        id: 'usage_123',
        subscription_item: 'si_123',
        quantity: 5,
      };

      mockStripeInstance.subscriptionItems.createUsageRecord.mockResolvedValue(
        mockUsageRecord
      );

      const result = await repo.recordUsage('si_123', 5);

      expect(result.subscription_item).toBe('si_123');
    });
  });
});
