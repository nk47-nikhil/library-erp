import 'dotenv/config';
import { z } from 'zod';

const isProd = process.env.NODE_ENV === 'production';

const devDefaults = {
  PORT: '4000',
  NODE_ENV: 'development',
  JWT_SECRET: 'dev-secret-change-in-production',
  JWT_EXPIRES_IN: '7d',
  TURSO_DATABASE_URL: 'file:./data/library.db',
  CORS_ORIGIN: 'http://localhost:5173',
  R2_ACCOUNT_ID: 'dev-r2-account-id',
  R2_ACCESS_KEY_ID: 'dev-r2-access-key',
  R2_SECRET_ACCESS_KEY: 'dev-r2-secret-key',
  R2_BUCKET_NAME: 'library-erp-media',
  SMTP_HOST: 'smtp.gmail.com',
  SMTP_PORT: '587',
  SMTP_USER: 'dev@library.local',
  SMTP_PASS: 'dev-smtp-pass',
  SMTP_FROM: 'LibraryERP <dev@library.local>',
  RAZORPAY_KEY_ID: 'dev-rzp-key-id',
  RAZORPAY_KEY_SECRET: 'dev-rzp-key-secret',
};

const rawEnv = isProd
  ? process.env
  : {
      ...devDefaults,
      ...Object.fromEntries(
        Object.entries(process.env).filter(([, v]) => v !== undefined && v !== '')
      ),
    };

const envSchema = z
  .object({
    PORT: z.coerce.number().int().positive('PORT must be a positive integer'),
    NODE_ENV: z.enum(['development', 'production', 'test']),
    JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
    JWT_EXPIRES_IN: z.string().min(1, 'JWT_EXPIRES_IN is required'),
    TURSO_DATABASE_URL: z.string().min(1, 'TURSO_DATABASE_URL is required'),
    TURSO_AUTH_TOKEN: z.string().optional(),
    CORS_ORIGIN: z.string().url('CORS_ORIGIN must be a valid URL'),
    R2_ACCOUNT_ID: z.string().min(1, 'R2_ACCOUNT_ID is required'),
    R2_ACCESS_KEY_ID: z.string().min(1, 'R2_ACCESS_KEY_ID is required'),
    R2_SECRET_ACCESS_KEY: z.string().min(1, 'R2_SECRET_ACCESS_KEY is required'),
    R2_BUCKET_NAME: z.string().min(1, 'R2_BUCKET_NAME is required'),
    SMTP_HOST: z.string().min(1, 'SMTP_HOST is required'),
    SMTP_PORT: z.coerce.number().int().positive(),
    SMTP_USER: z.string().min(1, 'SMTP_USER is required'),
    SMTP_PASS: z.string().min(1, 'SMTP_PASS is required'),
    SMTP_FROM: z.string().min(1, 'SMTP_FROM is required'),
    RAZORPAY_KEY_ID: z.string().min(1, 'RAZORPAY_KEY_ID is required'),
    RAZORPAY_KEY_SECRET: z.string().min(1, 'RAZORPAY_KEY_SECRET is required'),
  })
  .superRefine((data, ctx) => {
    if (!data.TURSO_DATABASE_URL.startsWith('file:') && !data.TURSO_AUTH_TOKEN) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['TURSO_AUTH_TOKEN'],
        message: 'TURSO_AUTH_TOKEN is required when using a remote Turso URL',
      });
    }
  });

const parsed = envSchema.safeParse(rawEnv);

if (!parsed.success) {
  console.error(`❌ Missing or invalid environment variables (${isProd ? 'production' : 'development'}):`);
  for (const issue of parsed.error.issues) {
    console.error(`   - ${issue.path.join('.')}: ${issue.message}`);
  }
  process.exit(1);
}

const data = parsed.data;

export const env = {
  port: data.PORT,
  nodeEnv: data.NODE_ENV,
  isProd,
  jwtSecret: data.JWT_SECRET,
  jwtExpiresIn: data.JWT_EXPIRES_IN,
  tursoUrl: data.TURSO_DATABASE_URL,
  tursoToken: data.TURSO_AUTH_TOKEN,
  corsOrigin: data.CORS_ORIGIN,
  r2: {
    accountId: data.R2_ACCOUNT_ID,
    accessKeyId: data.R2_ACCESS_KEY_ID,
    secretAccessKey: data.R2_SECRET_ACCESS_KEY,
    bucketName: data.R2_BUCKET_NAME,
  },
  smtp: {
    host: data.SMTP_HOST,
    port: data.SMTP_PORT,
    user: data.SMTP_USER,
    pass: data.SMTP_PASS,
    from: data.SMTP_FROM,
  },
  razorpay: {
    keyId: data.RAZORPAY_KEY_ID,
    keySecret: data.RAZORPAY_KEY_SECRET,
  },
};
