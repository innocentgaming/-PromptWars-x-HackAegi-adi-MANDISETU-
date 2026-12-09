import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { paginationQuerySchema } from '@mandisetu/shared';
import { apiCache } from '../../lib/cache.js';
import { prisma } from '../../lib/prisma.js';
import { paginated } from '../../lib/response.js';

const commoditySearchSchema = paginationQuerySchema.extend({
  q: z.string().trim().optional(),
  category: z.string().trim().optional(),
});

const marketSearchSchema = paginationQuerySchema.extend({
  q: z.string().trim().optional(),
  state: z.string().trim().optional(),
  district: z.string().trim().optional(),
});

export async function commoditiesRoutes(app: FastifyInstance): Promise<void> {
  app.get('/', async (request) => {
    const query = commoditySearchSchema.parse(request.query);
    const cacheKey = `commodities:${JSON.stringify(query)}`;
    const cached = apiCache.get<{ items: unknown[]; total: number }>(cacheKey);
    if (cached) {
      return paginated(cached.items, cached.total, query.page, query.limit, {
        requestId: request.id,
      });
    }

    const where = {
      ...(query.q ? { name: { contains: query.q } } : {}),
      ...(query.category ? { category: query.category } : {}),
    };

    const [items, total] = await Promise.all([
      prisma.commodity.findMany({
        where,
        orderBy: { name: 'asc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.commodity.count({ where }),
    ]);

    apiCache.set(cacheKey, { items, total }, 30_000);
    return paginated(items, total, query.page, query.limit, { requestId: request.id });
  });

  app.get('/markets', async (request) => {
    const query = marketSearchSchema.parse(request.query);
    const where = {
      ...(query.q ? { name: { contains: query.q } } : {}),
      ...(query.state ? { state: query.state } : {}),
      ...(query.district ? { district: query.district } : {}),
    };

    const [items, total] = await Promise.all([
      prisma.market.findMany({
        where,
        orderBy: [{ state: 'asc' }, { name: 'asc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.market.count({ where }),
    ]);

    return paginated(items, total, query.page, query.limit, { requestId: request.id });
  });
}
