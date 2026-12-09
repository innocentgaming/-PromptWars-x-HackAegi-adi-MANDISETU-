import type { FastifyInstance } from 'fastify';
import { paginationQuerySchema } from '@mandisetu/shared';
import { requireRole } from '../../lib/auth-guard.js';
import { prisma } from '../../lib/prisma.js';
import { ok, paginated } from '../../lib/response.js';

export async function adminRoutes(app: FastifyInstance): Promise<void> {
  app.get('/analytics/overview', { preHandler: [requireRole('ADMIN')] }, async (request) => {
    const [users, markets, commodities, prices, fpos, verifiedBuyers, orders] = await Promise.all([
      prisma.user.count(),
      prisma.market.count(),
      prisma.commodity.count(),
      prisma.marketPrice.count(),
      prisma.fpo.count(),
      prisma.buyerProfile.count({ where: { verificationStatus: 'VERIFIED' } }),
      prisma.order.count(),
    ]);

    return ok(
      {
        users,
        markets,
        commodities,
        marketPriceRecords: prices,
        fpos,
        verifiedBuyers,
        orders,
      },
      { requestId: request.id },
    );
  });

  app.get('/audit-logs', { preHandler: [requireRole('ADMIN')] }, async (request) => {
    const query = paginationQuerySchema.parse(request.query);
    const [items, total] = await Promise.all([
      prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.auditLog.count(),
    ]);
    return paginated(items, total, query.page, query.limit, { requestId: request.id });
  });

  app.get('/users', { preHandler: [requireRole('ADMIN')] }, async (request) => {
    const query = paginationQuerySchema.parse(request.query);
    const [items, total] = await Promise.all([
      prisma.user.findMany({
        select: {
          id: true,
          name: true,
          phone: true,
          role: true,
          preferredLocale: true,
          isActive: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.user.count(),
    ]);
    return paginated(items, total, query.page, query.limit, { requestId: request.id });
  });

  app.get('/sources', { preHandler: [requireRole('ADMIN')] }, async (request) => {
    const sources = await prisma.priceSource.findMany({
      include: { _count: { select: { prices: true } } },
      orderBy: { code: 'asc' },
    });
    return ok(sources, { requestId: request.id });
  });
}
