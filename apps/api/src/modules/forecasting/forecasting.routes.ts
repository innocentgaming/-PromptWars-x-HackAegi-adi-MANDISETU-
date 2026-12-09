import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { ok } from '../../lib/response.js';
import { computeRollingBaselineForecast } from './forecasting.service.js';

const forecastQuerySchema = z.object({
  commodityId: z.string().min(1),
  marketId: z.string().optional(),
  horizonDays: z.coerce.number().int().min(1).max(30).default(7),
});

export async function forecastingRoutes(app: FastifyInstance): Promise<void> {
  app.get('/', async (request) => {
    const query = forecastQuerySchema.parse(request.query);
    const points = await prisma.marketPrice.findMany({
      where: {
        commodityId: query.commodityId,
        ...(query.marketId ? { marketId: query.marketId } : {}),
      },
      select: { modalPrice: true, observationDate: true },
      orderBy: { observationDate: 'asc' },
      take: 90,
    });

    const forecast = computeRollingBaselineForecast(points, query.horizonDays);
    return ok(forecast, {
      provenance: 'ESTIMATED_CALCULATION',
      disclaimer: forecast.disclaimer,
      requestId: request.id,
    });
  });
}
