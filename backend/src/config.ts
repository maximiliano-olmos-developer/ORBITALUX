import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().default(8787),
  DATABASE_URL: z.string().min(1),
  SUPABASE_JWT_SECRET: z.string().min(1).optional(),
  SUPABASE_JWKS_URL: z.string().url().optional(),
  ALLOWED_ORIGINS: z.string().default(''),
  AI_PROVIDER: z.enum(['anthropic']).default('anthropic'),
  ANTHROPIC_API_KEY: z.string().min(1).optional(),
  AI_MODEL: z.string().min(1).default('claude-sonnet-5-5'),
  AI_DAILY_TOKEN_BUDGET: z.coerce.number().int().positive().default(2_000_000),
}).refine((c) => c.SUPABASE_JWT_SECRET || c.SUPABASE_JWKS_URL, { message: 'Set SUPABASE_JWT_SECRET or SUPABASE_JWKS_URL' });

export type Config = z.infer<typeof schema>;
export const loadConfig = (env: NodeJS.ProcessEnv = process.env): Config => schema.parse(env);
