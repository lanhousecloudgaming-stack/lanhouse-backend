import fastifyJwt from '@fastify/jwt';
import { config } from '../config';

export async function registerAuth(app: any) {
  await app.register(fastifyJwt, { secret: config.JWT_SECRET });

  app.decorate('authenticate', async (req: any, reply: any) => {
    try {
      await req.jwtVerify();
    } catch (error) {
      reply.code(401).send({ error: 'Unauthorized' });
    }
  });
}
