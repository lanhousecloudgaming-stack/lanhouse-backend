import { Knex } from 'knex';
import { User } from '../types';

export class UserRepository {
  constructor(private db: Knex) {}

  async create(data: {
    email: string;
    passwordHash: string;
    subscriptionPlan: 'pro' | 'ultra';
  }): Promise<User> {
    const [user] = await this.db('users')
      .insert({
        email: data.email,
        password_hash: data.passwordHash,
        subscription_plan: data.subscriptionPlan,
      })
      .returning('*');

    return user;
  }

  async findByEmail(email: string): Promise<User | null> {
    const user = await this.db('users')
      .where({ email })
      .first();

    return user || null;
  }

  async getById(id: string): Promise<User | null> {
    const user = await this.db('users')
      .where({ id })
      .first();

    return user || null;
  }

  async updateSubscription(
    id: string,
    data: {
      stripeCustomerId?: string;
      stripeSubscriptionId?: string;
      subscriptionPlan?: 'pro' | 'ultra';
    }
  ): Promise<User> {
    const updateData: any = {};
    if (data.stripeCustomerId) {
      updateData.stripe_customer_id = data.stripeCustomerId;
    }
    if (data.stripeSubscriptionId) {
      updateData.stripe_subscription_id = data.stripeSubscriptionId;
    }
    if (data.subscriptionPlan) {
      updateData.subscription_plan = data.subscriptionPlan;
    }

    const [user] = await this.db('users')
      .where({ id })
      .update(updateData)
      .returning('*');

    return user;
  }
}
