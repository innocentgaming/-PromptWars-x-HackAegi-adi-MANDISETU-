import type { CommodityUnit, DataProvenance } from './enums.js';
import type { NetRealizationInput } from './schemas.js';

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta?: {
    provenance?: DataProvenance;
    disclaimer?: string;
    requestId?: string;
    timestamp: string;
  };
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
    requestId?: string;
  };
}

const UNIT_TO_KG: Record<CommodityUnit, number> = {
  KG: 1,
  QUINTAL: 100,
  TON: 1000,
};

export function convertQuantity(
  quantity: number,
  fromUnit: CommodityUnit,
  toUnit: CommodityUnit,
): number {
  if (fromUnit === toUnit) return quantity;
  const inKg = quantity * UNIT_TO_KG[fromUnit];
  return roundCurrency(inKg / UNIT_TO_KG[toUnit]);
}

export function convertPricePerUnit(
  pricePerUnit: number,
  fromUnit: CommodityUnit,
  toUnit: CommodityUnit,
): number {
  if (fromUnit === toUnit) return pricePerUnit;
  const pricePerKg = pricePerUnit / UNIT_TO_KG[fromUnit];
  return roundCurrency(pricePerKg * UNIT_TO_KG[toUnit]);
}

export interface NetRealizationBreakdown {
  grossRevenue: number;
  transportCost: number;
  loadingUnloadingCost: number;
  mandiFee: number;
  commissionFee: number;
  packagingCost: number;
  totalDeductions: number;
  estimatedNetRealization: number;
  effectiveNetPricePerUnit: number;
  unitConversionApplied: string | null;
  provenance: 'ESTIMATED_CALCULATION';
  disclaimer: string;
}

/**
 * Deterministic calculation for estimated net realization after logistics and market fees.
 * Supports explicit unit conversion when quotedUnit differs from input.unit.
 */
export function calculateNetRealization(
  input: NetRealizationInput,
  quotedUnit: CommodityUnit = input.unit,
): NetRealizationBreakdown {
  const normalizedPricePerUnit = convertPricePerUnit(
    input.quotedPricePerUnit,
    quotedUnit,
    input.unit,
  );
  const unitConversionApplied =
    quotedUnit !== input.unit
      ? `Converted quoted price from ₹${input.quotedPricePerUnit}/${quotedUnit} to ₹${normalizedPricePerUnit}/${input.unit}`
      : null;

  const grossRevenue = roundCurrency(input.quantity * normalizedPricePerUnit);
  const transportCost = roundCurrency(
    input.distanceKm * input.transportRatePerKmPerUnit * input.quantity,
  );
  const loadingUnloadingCost = roundCurrency(input.loadingUnloadingCost);
  const mandiFee = roundCurrency((grossRevenue * input.mandiFeePercent) / 100);
  const commissionFee = roundCurrency((grossRevenue * input.commissionPercent) / 100);
  const packagingCost = roundCurrency(input.packagingCost);

  const totalDeductions = roundCurrency(
    transportCost + loadingUnloadingCost + mandiFee + commissionFee + packagingCost,
  );
  const estimatedNetRealization = roundCurrency(grossRevenue - totalDeductions);
  const effectiveNetPricePerUnit = roundCurrency(estimatedNetRealization / input.quantity);

  return {
    grossRevenue,
    transportCost,
    loadingUnloadingCost,
    mandiFee,
    commissionFee,
    packagingCost,
    totalDeductions,
    estimatedNetRealization,
    effectiveNetPricePerUnit,
    unitConversionApplied,
    provenance: 'ESTIMATED_CALCULATION',
    disclaimer:
      'Estimated net realization based on user-supplied or default cost assumptions. Not a guaranteed market payout.',
  };
}

function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
