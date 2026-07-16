import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number().default(5002),
  INTERNAL_JWT_SECRET: z.string().default('careloop_internal_jwt_secret_key_54321'),
  REDIS_URL: z.string().default('redis://localhost:6379')
});

export const env = envSchema.parse({
  PORT: process.env.APPOINTMENT_SERVICE_PORT,
  INTERNAL_JWT_SECRET: process.env.INTERNAL_JWT_SECRET,
  REDIS_URL: process.env.REDIS_URL
});
