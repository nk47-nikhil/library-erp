import { createClient } from '@libsql/client';
import { PrismaLibSQL } from '@prisma/adapter-libsql';
import { PrismaClient } from '@prisma/client';
import { env } from '../config/env.js';

export const libsql = createClient({
  url: env.tursoUrl,
  authToken: env.tursoToken,
});

const adapter = new PrismaLibSQL({
  url: env.tursoUrl,
  authToken: env.tursoToken,
});

export const prisma = new PrismaClient({ adapter });

export async function checkDbConnection() {
  await prisma.$queryRaw`SELECT 1`;
}
