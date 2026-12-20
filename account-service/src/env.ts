import { z } from 'zod';

// Checked at startup, so a missing setting stops the service with a clear message.
const envSchema = z.looseObject({
  MONGODB_URI: z
    .string('MONGODB_URI is missing. Add it to .env.')
    .startsWith(
      'mongodb',
      'MONGODB_URI in .env must be a MongoDB connection string.',
    ),
  JWT_SECRET: z
    .string('JWT_SECRET is missing. Add it to .env.')
    .min(32, 'JWT_SECRET in .env must be at least 32 characters.'),
});

export function validateEnv(env: Record<string, unknown>) {
  const result = envSchema.safeParse(env);
  if (!result.success) {
    throw new Error(z.prettifyError(result.error));
  }
  return result.data;
}
