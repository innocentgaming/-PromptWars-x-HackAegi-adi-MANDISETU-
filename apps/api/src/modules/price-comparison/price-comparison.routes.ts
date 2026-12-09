import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { COMMODITY_UNITS, QUALITY_GRADES, calculateNetRealization } from '@mandisetu/shared';
import { prisma } from '../../lib/prisma.js';
import { ok } from '../../lib/response.js';
import { computeOpportunityRanking } from './ranking.service.js';

const compareQuerySchema = z.object({
  commodityId: z.string().min(1),
  grade: z.enum(QUALITY_GRADES).default('FAQ'),
  unit: z.enum(COMMODITY_UNITS).default('QUINTAL'),
  quantity: z.coerce.number().positive().default(10),
  assumedDistanceKm: z.coerce.number().nonnegative().default(35),
  state: z.string().optional(),
  sortBy: z.enum(['score', 'netRealization', 'modalPrice', 'distance']).default('score'),
});

export async function priceComparisonRoutes(app: FastifyInstance): Promise<void> {
  app.get('/', async (request) => {
    const query = compareQuerySchema.parse(request.query);

    const prices = await prisma.marketPrice.findMany({
      where: {
        commodityId: query.commodityId,
        grade: query.grade,
        ...(query.state ? { market: { state: query.state } } : {}),
      },
      include: {
        market: { include: { handlingCharges: true } },
        commodity: true,
        priceSource: true,
      },
      orderBy: { observationDate: 'desc' },
      take: 30,
    });

    // Keep latest observation per market
    const latestByMarket = new Map<string, (typeof prices)[number]>();
    for (const entry of prices) {
      if (!latestByMarket.has(entry.marketId)) {
        latestByMarket.set(entry.marketId, entry);
      }
    }

    const rawEntries = Array.from(latestByMarket.values()).map((entry, index) => {
      const distanceKm = query.assumedDistanceKm + index * 18;
      const handlingPerUnit = entry.market.handlingCharges.reduce(
        (sum, c) => sum + c.amountPerUnit,
        0,
      );
      const hasMissingHandlingCharges = handlingPerUnit === 0;
      const loadingUnloadingCost = handlingPerUnit > 0 ? handlingPerUnit * query.quantity : 250;

      const realization = calculateNetRealization(
        {
          commodityName: entry.commodity.name,
          grade: entry.grade as (typeof QUALITY_GRADES)[number],
          unit: query.unit,
          quantity: query.quantity,
          quotedPricePerUnit: entry.modalPrice,
          distanceKm,
          transportRatePerKmPerUnit: 2.5,
          loadingUnloadingCost,
          mandiFeePercent: entry.market.mandiFeePct,
          commissionPercent: 2.0,
          packagingCost: 150,
        },
        entry.unit as (typeof COMMODITY_UNITS)[number],
      );

      const ageDays = Math.max(
        0,
        Math.floor((Date.now() - entry.observationDate.getTime()) / (1000 * 60 * 60 * 24)),
      );

      return {
        entry,
        distanceKm,
        ageDays,
        hasMissingHandlingCharges,
        realization,
      };
    });

    const maxNet = Math.max(1, ...rawEntries.map((r) => r.realization.estimatedNetRealization));

    const comparisons = rawEntries.map((item) => {
      const rankingBreakdown = computeOpportunityRanking({
        estimatedNetRealization: item.realization.estimatedNetRealization,
        maxNetRealizationAcrossMarkets: maxNet,
        ageDays: item.ageDays,
        isVerified: item.entry.isVerified,
        isOfficialSource: item.entry.priceSource?.isOfficial ?? true,
        distanceKm: item.distanceKm,
        hasExactCoordinates: Boolean(
          item.entry.market.latitude !== null && item.entry.market.longitude !== null,
        ),
        hasMissingHandlingCharges: item.hasMissingHandlingCharges,
      });

      return {
        marketId: item.entry.market.id,
        marketName: item.entry.market.name,
        district: item.entry.market.district,
        state: item.entry.market.state,
        commodityName: item.entry.commodity.name,
        grade: item.entry.grade,
        unit: item.entry.unit,
        observationDate: item.entry.observationDate,
        updatedAt: item.entry.updatedAt,
        lastSyncedAt: item.entry.priceSource?.lastSyncedAt ?? null,
        sourceName: item.entry.sourceName,
        verifiedModalPrice: item.entry.modalPrice,
        distanceKm: item.distanceKm,
        realization: item.realization,
        rankingBreakdown,
      };
    });

    comparisons.sort((a, b) => {
      if (query.sortBy === 'netRealization') {
        return b.realization.estimatedNetRealization - a.realization.estimatedNetRealization;
      }
      if (query.sortBy === 'modalPrice') {
        return b.verifiedModalPrice - a.verifiedModalPrice;
      }
      if (query.sortBy === 'distance') {
        return a.distanceKm - b.distanceKm;
      }
      return b.rankingBreakdown.compositeScore - a.rankingBreakdown.compositeScore;
    });

    return ok(comparisons, {
      provenance: 'ESTIMATED_CALCULATION',
      disclaimer:
        'Market prices are verified records; net realization and opportunity rankings are estimates based on assumed distance and fee parameters.',
      requestId: request.id,
    });
  });
}
