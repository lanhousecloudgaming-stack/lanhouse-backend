import { FastifyInstance } from 'fastify';
import { Knex } from 'knex';
import { UserRepository } from '../repositories/user-repository';
import { AuthService } from '../services/auth-service';
import { RegisterRequest, LoginRequest } from '../types';

export async function registerAuthRoutes(app: FastifyInstance, db: Knex) {
  const userRepo = new UserRepository(db);
  const authService = new AuthService(userRepo);

  // POST /auth/register
  app.post('/auth/register', async (req: any, reply: any) => {
    try {
      const body = req.body as RegisterRequest;

      // Validate email format
      if (!body.email || !body.email.includes('@')) {
        return reply.code(400).send({ error: 'Invalid email format' });
      }

      // Validate password length
      if (!body.password || body.password.length < 8) {
        return reply.code(400).send({ error: 'Password must be at least 8 characters' });
      }

      // Validate subscription plan
      if (!body.subscriptionPlan || !['pro', 'ultra'].includes(body.subscriptionPlan)) {
        return reply.code(400).send({ error: 'Invalid subscription plan' });
      }

      const result = await authService.register({
        email: body.email,
        password: body.password,
        subscriptionPlan: body.subscriptionPlan,
      });

      reply.code(201).send(result);
    } catch (error: any) {
      if (error.message === 'Email already registered') {
        return reply.code(409).send({ error: error.message });
      }

      if (
        error.message === 'Invalid email format' ||
        error.message === 'Password must be at least 8 characters'
      ) {
        return reply.code(400).send({ error: error.message });
      }

      console.error('Register failed:', error);
      reply.code(500).send({ error: 'Failed to register user' });
    }
  });

  // POST /auth/login
  app.post('/auth/login', async (req: any, reply: any) => {
    try {
      const body = req.body as LoginRequest;

      // Validate email and password provided
      if (!body.email || !body.password) {
        return reply.code(400).send({ error: 'Email and password are required' });
      }

      const result = await authService.login({
        email: body.email,
        password: body.password,
      });

      reply.code(200).send(result);
    } catch (error: any) {
      if (error.message === 'Invalid email or password') {
        return reply.code(401).send({ error: error.message });
      }

      console.error('Login failed:', error);
      reply.code(500).send({ error: 'Failed to login' });
    }
  });
}
