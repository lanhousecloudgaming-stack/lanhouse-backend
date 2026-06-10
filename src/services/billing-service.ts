import { StripeRepository } from '../repositories/stripe-repository';
import { UserRepository } from '../repositories/user-repository';

export interface PlanTier {
  tier: 'pro' | 'ultra';
  priceId: string;
  hoursIncluded: number;
  costPerExtraHour: number;
}

const PLANS: Record<string, PlanTier> = {
  pro: {
    tier: 'pro',
    priceId: 'price_1TgslgFQYLAiRddl2V9e3Qd8', // 30/month, 100 hours
    hoursIncluded: 100,
    costPerExtraHour: 0.5,
  },
  ultra: {
    tier: 'ultra',
    priceId: 'price_1TgslgFQYLAiRddl3B7f4Re9', // 100/month, 500 hours
    hoursIncluded: 500,
    costPerExtraHour: 0.3,
  },
};

export class BillingService {
  constructor(
    private stripeRepo: StripeRepository,
    private userRepo: UserRepository
  ) {}

  async createSubscription(
    userId: string,
    planTier: 'pro' | 'ultra',
    userEmail: string
  ): Promise<{ subscriptionId: string; customerId: string }> {
    const plan = PLANS[planTier];
    if (!plan) {
      throw new Error(`Invalid plan: ${planTier}`);
    }

    const customer = await this.stripeRepo.createCustomer(userEmail, userId);

    const subscription = await this.stripeRepo.createSubscription(
      customer.id,
      plan.priceId,
      { userId, planTier }
    );

    await this.userRepo.updateSubscription(userId, {
      stripeCustomerId: customer.id,
      stripeSubscriptionId: subscription.id,
      subscriptionPlan: planTier,
    });

    return {
      subscriptionId: subscription.id,
      customerId: customer.id,
    };
  }

  async getCurrentPlan(userId: string): Promise<PlanTier | null> {
    const user = await this.userRepo.getById(userId);
    if (!user || !user.subscription_plan) {
      return null;
    }

    return PLANS[user.subscription_plan] || null;
  }

  async changePlan(
    userId: string,
    newPlanTier: 'pro' | 'ultra'
  ): Promise<{ subscriptionId: string }> {
    const user = await this.userRepo.getById(userId);
    if (!user || !user.stripe_subscription_id) {
      throw new Error('User has no active subscription');
    }

    const newPlan = PLANS[newPlanTier];
    if (!newPlan) {
      throw new Error(`Invalid plan: ${newPlanTier}`);
    }

    const updatedSubscription = await this.stripeRepo.updateSubscription(
      user.stripe_subscription_id,
      newPlan.priceId
    );

    await this.userRepo.updateSubscription(userId, {
      subscriptionPlan: newPlanTier,
    });

    return {
      subscriptionId: updatedSubscription.id,
    };
  }

  async getInvoices(userId: string): Promise<any[]> {
    const user = await this.userRepo.getById(userId);
    if (!user || !user.stripe_customer_id) {
      throw new Error('User has no Stripe customer');
    }

    return this.stripeRepo.getInvoices(user.stripe_customer_id);
  }

  async getUpcomingInvoice(userId: string): Promise<any | null> {
    const user = await this.userRepo.getById(userId);
    if (!user || !user.stripe_customer_id) {
      return null;
    }

    return this.stripeRepo.getUpcomingInvoice(user.stripe_customer_id);
  }

  async recordUsage(userId: string, hoursUsed: number): Promise<void> {
    const user = await this.userRepo.getById(userId);
    if (!user || !user.stripe_subscription_id) {
      throw new Error('User has no active subscription');
    }

    const subscription = await this.stripeRepo.getSubscription(
      user.stripe_subscription_id
    );

    if (!subscription) {
      throw new Error('Subscription not found');
    }

    const usageItem = subscription.items.data.find(
      (item) => item.price.recurring?.usage_type === 'metered'
    );

    if (usageItem) {
      await this.stripeRepo.recordUsage(usageItem.id, hoursUsed);
    }
  }

  getPlanDetails(planTier: 'pro' | 'ultra'): PlanTier | null {
    return PLANS[planTier] || null;
  }

  getAllPlans(): PlanTier[] {
    return Object.values(PLANS);
  }
}
