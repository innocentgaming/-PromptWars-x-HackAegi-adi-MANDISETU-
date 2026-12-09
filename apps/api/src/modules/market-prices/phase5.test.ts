import { describe, expect, it } from 'vitest';
import { prisma } from '../../lib/prisma.js';
import {
  ingestMarketObservations,
  normalizeCommodityName,
  normalizeGrade,
  normalizeUnit,
  parseObservationDate,
} from './ingestion.service.js';
import { computeOpportunityRanking } from '../price-comparison/ranking.service.js';

describe('MANDISETU Phase 5 Market Data & Ranking Engine', () => {
  it('normalizes commodities, grades, units, and DD/MM/YYYY dates', () => {
    expect(normalizeCommodityName('Piyaz')).toBe('Onion');
    expect(normalizeGrade('Medium')).toBe('B');
    expect(normalizeGrade('Grade A')).toBe('A');
    expect(normalizeUnit('Rs/Kg')).toBe('KG');
    expect(normalizeUnit('Rs/Quintal')).toBe('QUINTAL');

    const parsed = parseObservationDate('09/12/2026');
    expect(parsed?.toISOString().slice(0, 10)).toBe('2026-12-09');
  });

  it('rejects invalid prices and detects duplicate observations during ingestion', async () => {
    const uniqueDate = '2026-10-15';
    const uniqueMarket = `TestMandi-${Date.now()}`;
    const batch = [
      {
        commodity: 'Soybean',
        market: uniqueMarket,
        district: 'Indore',
        state: 'Madhya Pradesh',
        grade: 'FAQ',
        unit: 'QUINTAL',
        minPrice: 4100,
        modalPrice: 4350,
        maxPrice: 4600,
        arrivalDate: uniqueDate,
      },
      {
        commodity: 'Soybean',
        market: uniqueMarket,
        district: 'Indore',
        state: 'Madhya Pradesh',
        grade: 'FAQ',
        unit: 'QUINTAL',
        minPrice: 5000, // Invalid: min > modal
        modalPrice: 4200,
        maxPrice: 4600,
        arrivalDate: uniqueDate,
      },
    ];

    const firstRun = await ingestMarketObservations(batch, 'AGMARKNET');
    expect(firstRun.inserted).toBe(1);
    expect(firstRun.rejectedInvalid).toBe(1);

    // Re-ingesting same valid record must be skipped as duplicate
    const secondRun = await ingestMarketObservations([batch[0]!], 'AGMARKNET');
    expect(secondRun.inserted).toBe(0);
    expect(secondRun.skippedDuplicates).toBe(1);

    await prisma.market.deleteMany({ where: { name: uniqueMarket } });
  });

  it('computes transparent opportunity ranking and flags stale/incomplete data', () => {
    const freshRank = computeOpportunityRanking({
      estimatedNetRealization: 40000,
      maxNetRealizationAcrossMarkets: 40000,
      ageDays: 0,
      isVerified: true,
      isOfficialSource: true,
      distanceKm: 20,
      hasExactCoordinates: true,
      hasMissingHandlingCharges: false,
    });

    expect(freshRank.compositeScore).toBeGreaterThan(95);
    expect(freshRank.isUncertain).toBe(false);
    expect(freshRank.missingDataFlags).toHaveLength(0);

    const staleRank = computeOpportunityRanking({
      estimatedNetRealization: 40000,
      maxNetRealizationAcrossMarkets: 40000,
      ageDays: 14,
      isVerified: true,
      isOfficialSource: true,
      distanceKm: 20,
      hasExactCoordinates: false,
      hasMissingHandlingCharges: true,
    });

    expect(staleRank.compositeScore).toBeLessThan(freshRank.compositeScore);
    expect(staleRank.isUncertain).toBe(true);
    expect(staleRank.missingDataFlags.length).toBe(3);
  });
});
