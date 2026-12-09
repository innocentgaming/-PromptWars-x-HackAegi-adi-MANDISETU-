import { PrismaClient } from '@prisma/client';

declare global {
  var __mandisetuPrisma: PrismaClient | undefined;
}

export const prisma =
  globalThis.__mandisetuPrisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalThis.__mandisetuPrisma = prisma;
}
