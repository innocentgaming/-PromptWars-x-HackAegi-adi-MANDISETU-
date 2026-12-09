import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { COMMODITY_UNITS, QUALITY_GRADES, marketPriceQuerySchema } from '@mandisetu/shared';
import { recordAuditLog } from '../../lib/audit.js';
import { requireRole } from '../../lib/auth-guard.js';
import { apiCache } from '../../lib/cache.js';
import { prisma } from '../../lib/prisma.js';
import { ok, paginated } from '../../lib/response.js';
import { ingestMarketObservations, syncFromDataGovIn } from './ingestion.service.js';

const paginatedPriceQuerySchema = marketPriceQuerySchema.extend({
  page: z.coerce.number().int().min(1).default(1),
});

const trendsQuerySchema = z.object({
  commodityId: z.string().min(1),
  marketId: z.string().optional(),
  grade: z.enum(QUALITY_GRADES).optional(),
  days: z.coerce.number().int().min(1).max(90).default(30),
});

const createMarketPriceSchema = z
  .object({
    marketId: z.string().min(1),
    commodityId: z.string().min(1),
    grade: z.enum(QUALITY_GRADES),
    unit: z.enum(COMMODITY_UNITS).default('QUINTAL'),
    minPrice: z.number().nonnegative(),
    maxPrice: z.number().nonnegative(),
    modalPrice: z.number().nonnegative(),
    observationDate: z.coerce.date(),
    sourceName: z.string().min(2).max(60).default('AGMARKNET'),
  })
  .refine((d) => d.minPrice <= d.modalPrice && d.modalPrice <= d.maxPrice, {
    message: 'Prices must satisfy minPrice <= modalPrice <= maxPrice',
  });

const ingestBatchSchema = z.object({
  sourceCode: z.string().min(2).max(40).default('AGMARKNET'),
  records: z
    .array(
      z.object({
        commodity: z.string().min(1),
        market: z.string().min(1),
        district: z.string().min(1),
        state: z.string().min(1),
        grade: z.string().optional(),
        unit: z.string().optional(),
        minPrice: z.number(),
        maxPrice: z.number(),
        modalPrice: z.number(),
        arrivalDate: z.string().min(4),
      }),
    )
    .min(1)
    .max(200),
});

export async function marketPricesRoutes(app: FastifyInstance): Promise<void> {
  app.get('/', async (request) => {
    const query = paginatedPriceQuerySchema.parse(request.query);
    const where = {
      ...(query.commodityId ? { commodityId: query.commodityId } : {}),
      ...(query.marketId ? { marketId: query.marketId } : {}),
      ...(query.grade ? { grade: query.grade } : {}),
      ...(query.state || query.district
        ? {
            market: {
              ...(query.state ? { state: query.state } : {}),
              ...(query.district ? { district: query.district } : {}),
            },
          }
        : {}),
    };

    const [prices, total] = await Promise.all([
      prisma.marketPrice.findMany({
        where,
        include: {
          market: true,
          commodity: true,
          priceSource: true,
          gradeRef: true,
          unitRef: true,
        },
        orderBy: { observationDate: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.marketPrice.count({ where }),
    ]);

    return paginated(prices, total, query.page, query.limit, {
      provenance: 'VERIFIED_MARKET_DATA',
      disclaimer:
        'Verified mandi prices sourced from official agricultural market records. Actual transaction prices depend on grade inspection.',
      requestId: request.id,
    });
  });

  app.get('/trends', async (request) => {
    const query = trendsQuerySchema.parse(request.query);
    const since = new Date(Date.now() - query.days * 24 * 60 * 60 * 1000);

    const observations = await prisma.marketPrice.findMany({
      where: {
        commodityId: query.commodityId,
        observationDate: { gte: since },
        ...(query.marketId ? { marketId: query.marketId } : {}),
        ...(query.grade ? { grade: query.grade } : {}),
      },
      include: { market: { select: { id: true, name: true, district: true } } },
      orderBy: { observationDate: 'asc' },
    });

    const modalValues = observations.map((o) => o.modalPrice);
    const first = modalValues[0] ?? 0;
    const latest = modalValues[modalValues.length - 1] ?? 0;
    const percentChange = first > 0 ? Math.round(((latest - first) / first) * 10000) / 100 : 0;

    return ok(
      {
        observations: observations.map((o) => ({
          id: o.id,
          marketId: o.marketId,
          marketName: o.market.name,
          district: o.market.district,
          grade: o.grade,
          unit: o.unit,
          minPrice: o.minPrice,
          maxPrice: o.maxPrice,
          modalPrice: o.modalPrice,
          observationDate: o.observationDate,
          sourceName: o.sourceName,
        })),
        summary: {
          count: observations.length,
          latestModalPrice: latest,
          minObserved: modalValues.length > 0 ? Math.min(...modalValues) : 0,
          maxObserved: modalValues.length > 0 ? Math.max(...modalValues) : 0,
          percentChange,
        },
      },
      {
        provenance: 'VERIFIED_MARKET_DATA',
        requestId: request.id,
      },
    );
  });

  app.post('/', { preHandler: [requireRole('ADMIN')] }, async (request, reply) => {
    const input = createMarketPriceSchema.parse(request.body);
    const created = await prisma.marketPrice.create({
      data: {
        ...input,
        isVerified: true,
      },
      include: { market: true, commodity: true },
    });

    apiCache.invalidatePrefix('commodities:');
    apiCache.invalidatePrefix('prices:');

    await recordAuditLog({
      actorId: request.authUser!.sub,
      entityType: 'MarketPrice',
      entityId: created.id,
      action: 'VERIFIED_PRICE_RECORDED',
      metadata: { sourceName: created.sourceName, modalPrice: created.modalPrice },
    });

    return reply.status(201).send(
      ok(created, {
        provenance: 'VERIFIED_MARKET_DATA',
        requestId: request.id,
      }),
    );
  });

  app.post('/ingest', { preHandler: [requireRole('ADMIN')] }, async (request) => {
    const input = ingestBatchSchema.parse(request.body);
    const summary = await ingestMarketObservations(
      input.records,
      input.sourceCode,
      request.authUser!.sub,
    );
    return ok(summary, { requestId: request.id });
  });

  app.post('/sync', { preHandler: [requireRole('ADMIN')] }, async (request) => {
    const summary = await syncFromDataGovIn(request.authUser!.sub);
    return ok(summary, { requestId: request.id });
  });
}
