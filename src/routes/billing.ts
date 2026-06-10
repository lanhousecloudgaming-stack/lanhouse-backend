import { Knex } from 'knex';
import { BillingService } from '../services/billing-service';
import { StripeRepository } from '../repositories/stripe-repository';
import { UserRepository } from '../repositories/user-repository';
import { SubscriptionRequest, ChangePlanRequest } from '../types';

export async function registerBillingRoutes(app: any, db: Knex) {
  const stripeRepo = new StripeRepository(process.env.STRIPE_SECRET_KEY!);
  const userRepo = new UserRepository(db);
  const billingService = new BillingService(stripeRepo, userRepo);

  // POST /billing/subscription
  app.post(
    '/billing/subscription',
    { onRequest: [app.authenticate] },
    async (req: any, reply: any) => {
      try {
        const userId = req.user?.sub;
        if (!userId) {
          return reply.code(401).send({ error: 'Unauthorized' });
        }

        const body = req.body as SubscriptionRequest;
        if (!['pro', 'ultra'].includes(body.planTier)) {
          return reply.code(400).send({ error: 'Invalid plan tier' });
        }

        const user = await userRepo.getById(userId);
        if (!user) {
          return reply.code(404).send({ error: 'User not found' });
        }

        const result = await billingService.createSubscription(
          userId,
          body.planTier,
          user.email
        );

        reply.code(201).send(result);
      } catch (error: any) {
        console.error('Create subscription failed:', error);
        reply.code(500).send({ error: 'Failed to create subscription' });
      }
    }
  );

  // PUT /billing/subscription
  app.put(
    '/billing/subscription',
    { onRequest: [app.authenticate] },
    async (req: any, reply: any) => {
      try {
        const userId = req.user?.sub;
        if (!userId) {
          return reply.code(401).send({ error: 'Unauthorized' });
        }

        const body = req.body as ChangePlanRequest;
        if (!['pro', 'ultra'].includes(body.newPlanTier)) {
          return reply.code(400).send({ error: 'Invalid plan tier' });
        }

        const result = await billingService.changePlan(userId, body.newPlanTier);
        reply.code(200).send(result);
      } catch (error: any) {
        if (error.message.includes('no active subscription')) {
          return reply.code(404).send({ error: 'No active subscription' });
        }
        console.error('Change plan failed:', error);
        reply.code(500).send({ error: 'Failed to change plan' });
      }
    }
  );

  // GET /billing/subscription
  app.get(
    '/billing/subscription',
    { onRequest: [app.authenticate] },
    async (req: any, reply: any) => {
      try {
        const userId = req.user?.sub;
        if (!userId) {
          return reply.code(401).send({ error: 'Unauthorized' });
        }

        const plan = await billingService.getCurrentPlan(userId);
        if (!plan) {
          return reply.code(404).send({ error: 'No subscription' });
        }

        reply.code(200).send(plan);
      } catch (error: any) {
        console.error('Get plan failed:', error);
        reply.code(500).send({ error: 'Failed to get plan' });
      }
    }
  );

  // GET /billing/invoices
  app.get(
    '/billing/invoices',
    { onRequest: [app.authenticate] },
    async (req: any, reply: any) => {
      try {
        const userId = req.user?.sub;
        if (!userId) {
          return reply.code(401).send({ error: 'Unauthorized' });
        }

        const invoices = await billingService.getInvoices(userId);
        reply.code(200).send({ invoices });
      } catch (error: any) {
        if (error.message.includes('no Stripe customer')) {
          return reply.code(404).send({ error: 'No Stripe customer' });
        }
        console.error('Get invoices failed:', error);
        reply.code(500).send({ error: 'Failed to get invoices' });
      }
    }
  );

  // GET /billing/upcoming
  app.get(
    '/billing/upcoming',
    { onRequest: [app.authenticate] },
    async (req: any, reply: any) => {
      try {
        const userId = req.user?.sub;
        if (!userId) {
          return reply.code(401).send({ error: 'Unauthorized' });
        }

        const upcoming = await billingService.getUpcomingInvoice(userId);
        if (!upcoming) {
          return reply.code(404).send({ error: 'No upcoming invoice' });
        }

        reply.code(200).send(upcoming);
      } catch (error: any) {
        console.error('Get upcoming failed:', error);
        reply.code(500).send({ error: 'Failed to get upcoming invoice' });
      }
    }
  );

  // POST /billing/webhook
  app.post('/billing/webhook', async (req: any, reply: any) => {
    try {
      const sig = req.headers['stripe-signature'];
      if (!sig) {
        return reply.code(400).send({ error: 'Missing signature' });
      }

      const event = stripeRepo.constructWebhookEvent(
        req.rawBody || JSON.stringify(req.body),
        sig,
        process.env.STRIPE_WEBHOOK_SECRET!
      );

      switch (event.type) {
        case 'payment_intent.succeeded':
          console.log('Payment succeeded');
          break;
        case 'customer.subscription.updated':
          console.log('Subscription updated');
          break;
        case 'invoice.paid':
          console.log('Invoice paid');
          break;
        default:
          console.log('Unhandled event');
      }

      reply.code(200).send({ received: true });
    } catch (error: any) {
      console.error('Webhook failed:', error.message);
      reply.code(400).send({ error: 'Webhook signature verification failed' });
    }
  });
}
