import { BillingService } from '../../src/services/billing-service';
import { StripeRepository } from '../../src/repositories/stripe-repository';
import { UserRepository } from '../../src/repositories/user-repository';

jest.mock('../../src/repositories/stripe-repository');
jest.mock('../../src/repositories/user-repository');

describe('BillingService', () => {
  let service: BillingService;
  let mockStripeRepo: jest.Mocked<StripeRepository>;
  let mockUserRepo: jest.Mocked<UserRepository>;

  beforeEach(() => {
    jest.clearAllMocks();

    mockStripeRepo = {
      createCustomer: jest.fn(),
      getCustomer: jest.fn(),
      createSubscription: jest.fn(),
      getSubscription: jest.fn(),
      updateSubscription: jest.fn(),
      getInvoices: jest.fn(),
      getUpcomingInvoice: jest.fn(),
      recordUsage: jest.fn(),
      constructWebhookEvent: jest.fn(),
    } as any;

    mockUserRepo = {
      create: jest.fn(),
      findByEmail: jest.fn(),
      getById: jest.fn(),
      updateSubscription: jest.fn(),
    } as any;

    service = new BillingService(mockStripeRepo, mockUserRepo);
  });

  describe('createSubscription', () => {
    it('creates customer and subscription', async () => {
      const mockCustomer = { id: 'cus_123', email: 'test@example.com' };
      const mockSubscription = { id: 'sub_456', customer: 'cus_123' };
      const mockUser = { id: 'user-123', email: 'test@example.com' };

      mockStripeRepo.createCustomer.mockResolvedValue(mockCustomer as any);
      mockStripeRepo.createSubscription.mockResolvedValue(mockSubscription as any);
      mockUserRepo.updateSubscription.mockResolvedValue(mockUser as any);

      const result = await service.createSubscription(
        'user-123',
        'pro',
        'test@example.com'
      );

      expect(result.customerId).toBe('cus_123');
      expect(result.subscriptionId).toBe('sub_456');
    });

    it('rejects invalid plan tier', async () => {
      await expect(
        service.createSubscription('user-123', 'invalid' as any, 'test@example.com')
      ).rejects.toThrow('Invalid plan');
    });
  });

  describe('getCurrentPlan', () => {
    it('returns current plan for user', async () => {
      const mockUser = {
        id: 'user-123',
        subscription_plan: 'pro',
      };

      mockUserRepo.getById.mockResolvedValue(mockUser as any);

      const result = await service.getCurrentPlan('user-123');

      expect(result?.tier).toBe('pro');
      expect(result?.hoursIncluded).toBe(100);
    });

    it('returns null if user has no plan', async () => {
      mockUserRepo.getById.mockResolvedValue(null);

      const result = await service.getCurrentPlan('user-123');

      expect(result).toBeNull();
    });
  });

  describe('changePlan', () => {
    it('updates subscription to new plan', async () => {
      const mockUser = {
        id: 'user-123',
        stripe_subscription_id: 'sub_456',
      };

      const mockUpdatedSubscription = {
        id: 'sub_456',
        customer: 'cus_123',
      };

      const mockUpdatedUser = {
        id: 'user-123',
        subscription_plan: 'ultra',
      };

      mockUserRepo.getById.mockResolvedValue(mockUser as any);
      mockStripeRepo.updateSubscription.mockResolvedValue(mockUpdatedSubscription as any);
      mockUserRepo.updateSubscription.mockResolvedValue(mockUpdatedUser as any);

      const result = await service.changePlan('user-123', 'ultra');

      expect(result.subscriptionId).toBe('sub_456');
    });

    it('throws if user has no subscription', async () => {
      mockUserRepo.getById.mockResolvedValue({ id: 'user-123' } as any);

      await expect(service.changePlan('user-123', 'ultra')).rejects.toThrow(
        'no active subscription'
      );
    });
  });

  describe('getInvoices', () => {
    it('returns invoices for user', async () => {
      const mockUser = {
        id: 'user-123',
        stripe_customer_id: 'cus_123',
      };

      const mockInvoices = [{ id: 'inv_1' }, { id: 'inv_2' }];

      mockUserRepo.getById.mockResolvedValue(mockUser as any);
      mockStripeRepo.getInvoices.mockResolvedValue(mockInvoices as any);

      const result = await service.getInvoices('user-123');

      expect(result).toHaveLength(2);
    });
  });

  describe('getPlanDetails', () => {
    it('returns plan details by tier', () => {
      const plan = service.getPlanDetails('pro');

      expect(plan?.tier).toBe('pro');
      expect(plan?.hoursIncluded).toBe(100);
    });

    it('returns null for invalid tier', () => {
      const plan = service.getPlanDetails('invalid' as any);

      expect(plan).toBeNull();
    });
  });

  describe('getAllPlans', () => {
    it('returns all available plans', () => {
      const plans = service.getAllPlans();

      expect(plans).toHaveLength(2);
    });
  });
});
