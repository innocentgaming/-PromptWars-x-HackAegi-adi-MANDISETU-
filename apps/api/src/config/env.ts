import 'dotenv/config';
import { z } from 'zod';

const DEFAULT_DEV_JWT_SECRET = 'mandisetu-local-dev-secret-key-change-in-prod-2026';

const WEAK_SECRET_PATTERNS = [
  DEFAULT_DEV_JWT_SECRET,
  'replace-with',
  'changeme',
  'placeholder',
  'example-secret',
  'local-dev-secret',
];

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  APP_NAME: z.string().default('MANDISETU'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  HOST: z.string().default('0.0.0.0'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  DATABASE_URL: z.string().min(1).default('file:./dev.db'),
  JWT_SECRET: z
    .string()
    .min(32, 'JWT_SECRET must be at least 32 characters')
    .default(DEFAULT_DEV_JWT_SECRET),
  JWT_EXPIRES_IN: z.string().default('7d'),
  BCRYPT_ROUNDS: z.coerce.number().int().min(4).max(14).default(10),
  GEMINI_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().default('gemini-2.5-flash'),
  DATA_GOV_API_KEY: z.string().optional().default(''),
});

export type AppEnv = z.infer<typeof envSchema>;

export function validateProductionSecrets(config: AppEnv): string[] {
  const errors: string[] = [];
  if (config.NODE_ENV !== 'production') return errors;

  const lowerSecret = config.JWT_SECRET.toLowerCase();
  if (WEAK_SECRET_PATTERNS.some((pattern) => lowerSecret.includes(pattern))) {
    errors.push('Production JWT_SECRET cannot use a development default or placeholder pattern.');
  }
  if (new Set(config.JWT_SECRET).size < 10) {
    errors.push('Production JWT_SECRET lacks sufficient character diversity.');
  }
  return errors;
}

export function loadValidatedEnv(rawEnv: NodeJS.ProcessEnv = process.env): AppEnv {
  const parsed = envSchema.safeParse(rawEnv);
  if (!parsed.success) {
    console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
    process.exit(1);
  }

  const prodErrors = validateProductionSecrets(parsed.data);
  if (prodErrors.length > 0) {
    console.error('CRITICAL:', prodErrors.join(' '));
    process.exit(1);
  }

  return parsed.data;
}

export const env = loadValidatedEnv(process.env);
