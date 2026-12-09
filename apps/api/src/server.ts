import { env } from './config/env.js';
import { buildApp } from './app.js';
import { logger } from './lib/logger.js';
import { prisma } from './lib/prisma.js';

async function start(): Promise<void> {
  const app = await buildApp();

  try {
    await app.listen({ port: env.PORT, host: env.HOST });
    logger.info({ port: env.PORT, host: env.HOST }, 'MANDISETU API server started');
  } catch (err) {
    logger.error({ err }, 'Failed to start server');
    await prisma.$disconnect();
    process.exit(1);
  }

  const shutdown = async () => {
    logger.info('Shutting down MANDISETU API...');
    await app.close();
    await prisma.$disconnect();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

void start();
