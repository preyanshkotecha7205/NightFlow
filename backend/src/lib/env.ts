import dotenv from 'dotenv';
import path from 'path';

export type RuntimeEnvironment = 'development' | 'test' | 'staging' | 'production';

export interface AppEnv {
  nodeEnv: RuntimeEnvironment;
  isLocalDevelopment: boolean;
  port: number;
  databaseUrl: string;
  jwtSecret: string;
  authTokenTtl: string;
  adminKey: string;
  stripeSecretKey?: string;
  stripeWebhookSecret?: string;
  dashboardUrl?: string;
  publicUrl?: string;
  corsOrigins: string[];
}

const DEV_JWT_SECRET = 'dev-jwt-secret-changeme';
const DEV_ADMIN_KEY = 'nightflow-admin-local';

let cachedEnv: AppEnv | null = null;

function normalizeEnvironment(value?: string): RuntimeEnvironment {
  switch ((value || 'development').toLowerCase()) {
    case 'production':
      return 'production';
    case 'staging':
      return 'staging';
    case 'test':
      return 'test';
    default:
      return 'development';
  }
}

function loadDotenvFiles(nodeEnv: RuntimeEnvironment) {
  const rootDir = path.resolve(__dirname, '../..');
  const files = [
    '.env',
    `.env.${nodeEnv}`,
    '.env.local',
    `.env.${nodeEnv}.local`,
  ];

  for (const file of files) {
    dotenv.config({
      path: path.resolve(rootDir, file),
      override: true,
    });
  }
}

function readEnvVar(
  name: string,
  {
    required = true,
    fallback,
    description,
  }: {
    required?: boolean;
    fallback?: string;
    description?: string;
  } = {},
) {
  const raw = process.env[name]?.trim();
  if (raw) return raw;

  if (fallback !== undefined) {
    process.env[name] = fallback;
    console.warn(
      `[env] ${name} is not set. Using local development fallback for ${description || name}.`,
    );
    return fallback;
  }

  if (!required) return undefined;

  throw new Error(`[env] Missing required environment variable: ${name}`);
}

function parseCorsOrigins(raw?: string) {
  if (!raw) return [];

  return raw
    .split(',')
    .map((value) => normalizeOriginValue(value, { allowExpoScheme: true }))
    .filter(Boolean);
}

function unique(values: Array<string | undefined>) {
  return Array.from(new Set(values.filter(Boolean))) as string[];
}

function normalizeOriginValue(
  raw?: string,
  {
    allowExpoScheme = false,
  }: {
    allowExpoScheme?: boolean;
  } = {},
) {
  const value = raw?.trim();
  if (!value) return undefined;

  if (allowExpoScheme && /^(exp|exps):\/\//i.test(value)) {
    return value.replace(/\/+$/, '');
  }

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(
      `[env] Expected a full origin such as https://api-staging.example.com, received: ${value}`,
    );
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error(
      `[env] Unsupported origin protocol for ${value}. Use http:// or https:// origins only.`,
    );
  }

  return parsed.origin;
}

export function loadEnvironment(): AppEnv {
  if (cachedEnv) return cachedEnv;

  const nodeEnv = normalizeEnvironment(process.env.NODE_ENV);
  process.env.NODE_ENV = nodeEnv;
  loadDotenvFiles(nodeEnv);

  const isLocalDevelopment = nodeEnv === 'development' || nodeEnv === 'test';
  const databaseUrl = readEnvVar('DATABASE_URL');
  const jwtSecret = readEnvVar('JWT_SECRET', {
    fallback: isLocalDevelopment ? DEV_JWT_SECRET : undefined,
    description: 'JWT signing',
  });
  const adminKey = readEnvVar('ADMIN_KEY', {
    fallback: isLocalDevelopment ? DEV_ADMIN_KEY : undefined,
    description: 'admin access',
  });
  const stripeSecretKey = readEnvVar('STRIPE_SECRET_KEY', {
    required: !isLocalDevelopment,
  });
  const stripeWebhookSecret = readEnvVar('STRIPE_WEBHOOK_SECRET', {
    required: !isLocalDevelopment,
  });
  const dashboardUrl = normalizeOriginValue(readEnvVar('DASHBOARD_URL', {
    required: !isLocalDevelopment,
  }));
  const publicUrl = normalizeOriginValue(readEnvVar('PUBLIC_URL', {
    required: !isLocalDevelopment,
  }));
  const authTokenTtl = readEnvVar('AUTH_TOKEN_TTL', { required: false }) || '7d';

  const port = Number(process.env.PORT || 3000);
  if (Number.isNaN(port)) {
    throw new Error(`[env] PORT must be a number. Received: ${process.env.PORT}`);
  }

  const corsOrigins = unique([
    'http://localhost:5173',
    'http://localhost:3000',
    'http://localhost:3001',
    'http://localhost:8081',
    'http://localhost:8082',
    dashboardUrl,
    publicUrl,
    ...parseCorsOrigins(process.env.CORS_ORIGINS),
  ]);

  cachedEnv = {
    nodeEnv,
    isLocalDevelopment,
    port,
    databaseUrl,
    jwtSecret,
    authTokenTtl,
    adminKey,
    stripeSecretKey,
    stripeWebhookSecret,
    dashboardUrl,
    publicUrl,
    corsOrigins,
  };

  return cachedEnv;
}

export const env = loadEnvironment();

export const isProductionLike = ['production', 'staging'].includes(env.nodeEnv);
export const isDevelopment = env.isLocalDevelopment;

export const getJwtSecret = () => env.jwtSecret;
export const getStripeSecretKey = () => env.stripeSecretKey || 'sk_test_placeholder';
export const getStripeWebhookSecret = () => env.stripeWebhookSecret || 'whsec_placeholder';
export const isMockStripeMode = () => env.isLocalDevelopment && getStripeSecretKey() === 'sk_test_placeholder';
export const getAppBaseUrl = () =>
  env.publicUrl ||
  process.env.PUBLIC_APP_URL?.trim() ||
  process.env.MOBILE_SUCCESS_URL?.trim() ||
  'http://localhost:3001';
export const getDashboardBaseUrl = () =>
  env.dashboardUrl || process.env.PUBLIC_APP_URL?.trim() || 'http://localhost:5173';
