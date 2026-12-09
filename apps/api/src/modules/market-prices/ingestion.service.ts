import type { CommodityUnit, QualityGrade } from '@mandisetu/shared';
import { env } from '../../config/env.js';
import { recordAuditLog } from '../../lib/audit.js';
import { prisma } from '../../lib/prisma.js';

export interface RawMarketObservation {
  commodity: string;
  market: string;
  district: string;
  state: string;
  grade?: string | undefined;
  unit?: string | undefined;
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
  arrivalDate: string; // YYYY-MM-DD or DD/MM/YYYY
  sourceCode?: string | undefined;
}

export interface IngestionSummary {
  sourceCode: string;
  received: number;
  inserted: number;
  skippedDuplicates: number;
  rejectedInvalid: number;
  errors: string[];
  syncedAt: string;
}

const COMMODITY_ALIASES: Record<string, string> = {
  piyaz: 'Onion',
  onion: 'Onion',
  gehu: 'Wheat',
  wheat: 'Wheat',
  soyabean: 'Soybean',
  soybean: 'Soybean',
};

export function normalizeCommodityName(raw: string): string {
  const key = raw.trim().toLowerCase();
  return COMMODITY_ALIASES[key] ?? raw.trim();
}

export function normalizeGrade(raw?: string): QualityGrade {
  const g = (raw ?? 'FAQ').trim().toUpperCase();
  if (g === 'A' || g === 'GRADE A' || g === 'LARGE') return 'A';
  if (g === 'B' || g === 'GRADE B' || g === 'MEDIUM') return 'B';
  if (g === 'C' || g === 'GRADE C' || g === 'SMALL') return 'C';
  return 'FAQ';
}

export function normalizeUnit(raw?: string): CommodityUnit {
  const u = (raw ?? 'QUINTAL').trim().toUpperCase();
  if (u.includes('KG')) return 'KG';
  if (u.includes('TON')) return 'TON';
  return 'QUINTAL';
}

export function parseObservationDate(raw: string): Date | null {
  const ddmmyyyy = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(raw.trim());
  if (ddmmyyyy) {
    const [, dd, mm, yyyy] = ddmmyyyy;
    const d = new Date(`${yyyy}-${mm}-${dd}T00:00:00.000Z`);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return null;
  // Normalize to midnight UTC for consistent duplicate detection
  return new Date(`${d.toISOString().slice(0, 10)}T00:00:00.000Z`);
}

export async function ingestMarketObservations(
  records: RawMarketObservation[],
  sourceCode = 'AGMARKNET',
  actorId?: string,
): Promise<IngestionSummary> {
  let inserted = 0;
  let skippedDuplicates = 0;
  let rejectedInvalid = 0;
  const errors: string[] = [];

  const isHistoricalSource = sourceCode.toUpperCase().includes('KAGGLE');

  const source = await prisma.priceSource.upsert({
    where: { code: sourceCode },
    update: { lastSyncedAt: new Date() },
    create: {
      code: sourceCode,
      name:
        sourceCode === 'AGMARKNET'
          ? 'AGMARKNET (Directorate of Marketing & Inspection)'
          : isHistoricalSource
            ? 'Kaggle Community Historical AGMARKNET Compilation'
            : sourceCode,
      isOfficial: !isHistoricalSource,
      lastSyncedAt: new Date(),
    },
  });

  for (const row of records) {
    if (
      row.minPrice < 0 ||
      row.modalPrice < 0 ||
      row.maxPrice < 0 ||
      row.minPrice > row.modalPrice ||
      row.modalPrice > row.maxPrice
    ) {
      rejectedInvalid++;
      errors.push(`Invalid price range for ${row.commodity} at ${row.market}`);
      continue;
    }

    const obsDate = parseObservationDate(row.arrivalDate);
    if (!obsDate) {
      rejectedInvalid++;
      errors.push(`Invalid observation date "${row.arrivalDate}" for ${row.commodity}`);
      continue;
    }

    const commodityName = normalizeCommodityName(row.commodity);
    const grade = normalizeGrade(row.grade);
    const unit = normalizeUnit(row.unit);

    const commodity = await prisma.commodity.upsert({
      where: { name: commodityName },
      update: {},
      create: { name: commodityName, category: 'CEREAL', defaultUnit: unit },
    });

    const apmcCode = `${row.state.slice(0, 2).toUpperCase()}-${row.district.slice(0, 3).toUpperCase()}-${row.market
      .slice(0, 4)
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')}`;
    const market = await prisma.market.upsert({
      where: { apmcCode },
      update: {},
      create: {
        name: row.market.trim(),
        apmcCode,
        district: row.district.trim(),
        state: row.state.trim(),
      },
    });

    const duplicate = await prisma.marketPrice.findFirst({
      where: {
        marketId: market.id,
        commodityId: commodity.id,
        grade,
        unit,
        observationDate: obsDate,
        sourceName: sourceCode,
      },
    });

    if (duplicate) {
      skippedDuplicates++;
      continue;
    }

    await prisma.marketPrice.create({
      data: {
        marketId: market.id,
        commodityId: commodity.id,
        sourceId: source.id,
        grade,
        unit,
        minPrice: row.minPrice,
        maxPrice: row.maxPrice,
        modalPrice: row.modalPrice,
        observationDate: obsDate,
        sourceName: sourceCode,
        isVerified: !isHistoricalSource,
      },
    });
    inserted++;
  }

  await recordAuditLog({
    actorId,
    entityType: 'PriceSource',
    entityId: source.id,
    action: 'MARKET_DATA_INGESTED',
    metadata: { received: records.length, inserted, skippedDuplicates, rejectedInvalid },
  });

  return {
    sourceCode,
    received: records.length,
    inserted,
    skippedDuplicates,
    rejectedInvalid,
    errors,
    syncedAt: new Date().toISOString(),
  };
}

/**
 * Pulls live AGMARKNET records from data.gov.in when DATA_GOV_API_KEY is configured.
 * Resource ID: 9ef84268-d588-465a-a308-a864a43d0070 (Current Daily Price of Various Commodities)
 */
export async function syncFromDataGovIn(actorId?: string): Promise<IngestionSummary> {
  if (!env.DATA_GOV_API_KEY) {
    return {
      sourceCode: 'AGMARKNET',
      received: 0,
      inserted: 0,
      skippedDuplicates: 0,
      rejectedInvalid: 0,
      errors: ['DATA_GOV_API_KEY is not configured; live sync skipped.'],
      syncedAt: new Date().toISOString(),
    };
  }

  const url = `https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070?api-key=${encodeURIComponent(env.DATA_GOV_API_KEY)}&format=json&limit=50`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`data.gov.in API returned HTTP ${response.status}`);
  }

  const payload = (await response.json()) as {
    records?: Array<{
      commodity?: string;
      market?: string;
      district?: string;
      state?: string;
      grade?: string;
      min_price?: string | number;
      max_price?: string | number;
      modal_price?: string | number;
      arrival_date?: string;
    }>;
  };

  const mapped: RawMarketObservation[] = (payload.records ?? []).map((r) => ({
    commodity: r.commodity ?? 'Unknown',
    market: r.market ?? 'Unknown Market',
    district: r.district ?? 'Unknown',
    state: r.state ?? 'Unknown',
    grade: r.grade ?? 'FAQ',
    unit: 'QUINTAL',
    minPrice: Number(r.min_price ?? 0),
    maxPrice: Number(r.max_price ?? 0),
    modalPrice: Number(r.modal_price ?? 0),
    arrivalDate: r.arrival_date ?? new Date().toISOString().slice(0, 10),
  }));

  return ingestMarketObservations(mapped, 'AGMARKNET', actorId);
}
