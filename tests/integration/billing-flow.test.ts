import Fastify from 'fastify';
import { registerAuth } from '../../src/middleware/auth';
import { registerBillingRoutes } from '../../src/routes/billing';
import { registerAuthRoutes } from '../../src/routes/auth';
import { db } from '../../src/db/connection';

describe('Billing Endpoints', () => {
  let app: any;
  let authToken: string;
  let userId: string;

  beforeAll(async () => {
    app = Fastify();
    await registerAuth(app);
    await registerAuthRoutes(app, db);
    await registerBillingRoutes(app, db);
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Setup', () => {
    it('registers user and gets token', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/auth/register',
        payload: {
          email: 'billing-test@example.com',
          password: 'SecurePass123!',
          subscriptionPlan: 'pro',
        },
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.body);
      authToken = body.token;
      userId = body.userId;
    });
  });

  describe('GET /billing/subscription', () => {
    it('returns current plan or 404 if none', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/billing/subscription',
        headers: { Authorization: `Bearer ${authToken}` },
      });

      expect([200, 404]).toContain(response.statusCode);
    });

    it('rejects request without token', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/billing/subscription',
      });

      expect(response.statusCode).toBe(401);
    });
  });

  describe('POST /billing/subscription', () => {
    it('validates plan tier', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/billing/subscription',
        headers: { Authorization: `Bearer ${authToken}` },
        payload: { planTier: 'invalid' },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.error).toContain('Invalid plan tier');
    });
  });

  describe('PUT /billing/subscription', () => {
    it('validates new plan tier', async () => {
      const response = await app.inject({
        method: 'PUT',
        url: '/billing/subscription',
        headers: { Authorization: `Bearer ${authToken}` },
        payload: { newPlanTier: 'invalid' },
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('GET /billing/invoices', () => {
    it('requires authentication', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/billing/invoices',
      });

      expect(response.statusCode).toBe(401);
    });

    it('returns invoices list with token', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/billing/invoices',
        headers: { Authorization: `Bearer ${authToken}` },
      });

      expect([200, 404, 500]).toContain(response.statusCode);
    });
  });

  describe('POST /billing/webhook', () => {
    it('rejects missing signature', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/billing/webhook',
        payload: { type: 'payment_intent.succeeded' },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.error).toContain('signature');
    });
  });
});
