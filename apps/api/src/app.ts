import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import Fastify from 'fastify';
import { env } from './config/env.js';
import { errorHandler } from './lib/errors.js';
import { logger } from './lib/logger.js';
import { prisma } from './lib/prisma.js';
import { ok } from './lib/response.js';
import { adminRoutes } from './modules/admin/admin.routes.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { buyersRoutes } from './modules/buyers/buyers.routes.js';
import { commoditiesRoutes } from './modules/commodities/commodities.routes.js';
import { farmersRoutes } from './modules/farmers/farmers.routes.js';
import { forecastingRoutes } from './modules/forecasting/forecasting.routes.js';
import { fposRoutes } from './modules/fpos/fpos.routes.js';
import { geminiRoutes } from './modules/gemini/gemini.routes.js';
import { i18nRoutes } from './modules/i18n/i18n.routes.js';
import { marketPricesRoutes } from './modules/market-prices/market-prices.routes.js';
import { netRealizationRoutes } from './modules/net-realization/net-realization.routes.js';
import { notificationsRoutes } from './modules/notifications/notifications.routes.js';
import { ordersRoutes } from './modules/orders/orders.routes.js';
import { priceComparisonRoutes } from './modules/price-comparison/price-comparison.routes.js';
import { transactionsRoutes } from './modules/transactions/transactions.routes.js';
import { transportCostsRoutes } from './modules/transport-costs/transport-costs.routes.js';

export async function buildApp() {
  const app = Fastify({
    loggerInstance: logger,
    bodyLimit: 1_048_576,
  });

  await app.register(helmet);
  await app.register(rateLimit, {
    max: env.NODE_ENV === 'test' ? 1000 : 120,
    timeWindow: '1 minute',
  });
  await app.register(cors, {
    origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
    credentials: true,
  });

  await app.register(swagger, {
    openapi: {
      info: {
        title: 'MANDISETU API',
        description:
          'AI-powered agricultural market intelligence platform API (Phase 1 Foundation)',
        version: '0.1.0',
      },
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
          },
        },
      },
    },
  });

  if (env.NODE_ENV !== 'production') {
    await app.register(swaggerUi, {
      routePrefix: '/docs',
    });
  }

  app.setErrorHandler(errorHandler);

  app.get('/health', async (request, reply) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return ok(
        {
          status: 'healthy',
          database: 'connected',
          service: env.APP_NAME,
          environment: env.NODE_ENV,
          geminiConfigured: Boolean(env.GEMINI_API_KEY),
        },
        { requestId: request.id },
      );
    } catch {
      return reply.status(503).send({
        success: false,
        error: { code: 'SERVICE_UNAVAILABLE', message: 'Database connectivity check failed' },
      });
    }
  });

  app.get('/ready', async (request, reply) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return ok(
        {
          ready: true,
          database: 'connected',
          uptimeSeconds: Math.round(process.uptime()),
          geminiMode: env.GEMINI_API_KEY ? 'live' : 'deterministic-fallback',
          agmarknetConfigured: Boolean(env.DATA_GOV_API_KEY),
        },
        { requestId: request.id },
      );
    } catch {
      return reply.status(503).send({
        success: false,
        error: { code: 'NOT_READY', message: 'Database readiness check failed' },
      });
    }
  });

  await app.register(
    async (v1) => {
      await v1.register(authRoutes, { prefix: '/auth' });
      await v1.register(farmersRoutes, { prefix: '/farmers' });
      await v1.register(commoditiesRoutes, { prefix: '/commodities' });
      await v1.register(marketPricesRoutes, { prefix: '/market-prices' });
      await v1.register(priceComparisonRoutes, { prefix: '/price-comparison' });
      await v1.register(transportCostsRoutes, { prefix: '/transport-costs' });
      await v1.register(netRealizationRoutes, { prefix: '/net-realization' });
      await v1.register(forecastingRoutes, { prefix: '/forecasts' });
      await v1.register(geminiRoutes, { prefix: '/gemini' });
      await v1.register(fposRoutes, { prefix: '/fpos' });
      await v1.register(buyersRoutes, { prefix: '/buyers' });
      await v1.register(ordersRoutes, { prefix: '/orders' });
      await v1.register(transactionsRoutes, { prefix: '/transactions' });
      await v1.register(notificationsRoutes, { prefix: '/notifications' });
      await v1.register(i18nRoutes, { prefix: '/i18n' });
      await v1.register(adminRoutes, { prefix: '/admin' });
    },
    { prefix: '/api/v1' },
  );

  return app;
}
