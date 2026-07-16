import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number().default(5001),
  INTERNAL_JWT_SECRET: z.string().default('careloop_internal_jwt_secret_key_54321'),
  CLIENT_JWT_SECRET: z.string().default('careloop_client_jwt_secret_key_12345'),
  REDIS_URL: z.string().default('redis://localhost:6379')
});

export const env = envSchema.parse({
  PORT: process.env.AUTH_SERVICE_PORT,
  INTERNAL_JWT_SECRET: process.env.INTERNAL_JWT_SECRET,
  CLIENT_JWT_SECRET: process.env.CLIENT_JWT_SECRET,
  REDIS_URL: process.env.REDIS_URL
});
