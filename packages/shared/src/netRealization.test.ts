import { describe, expect, it } from 'vitest';
import { calculateNetRealization, convertPricePerUnit, convertQuantity } from './netRealization.js';

describe('calculateNetRealization & unit conversion', () => {
  it('computes gross revenue, itemized deductions, and estimated net realization', () => {
    const result = calculateNetRealization({
      commodityName: 'Wheat',
      grade: 'A',
      unit: 'QUINTAL',
      quantity: 10,
      quotedPricePerUnit: 2400,
      distanceKm: 40,
      transportRatePerKmPerUnit: 2.5,
      loadingUnloadingCost: 300,
      mandiFeePercent: 1.5,
      commissionPercent: 2.0,
      packagingCost: 200,
    });

    expect(result.grossRevenue).toBe(24000);
    expect(result.transportCost).toBe(1000);
    expect(result.mandiFee).toBe(360);
    expect(result.commissionFee).toBe(480);
    expect(result.totalDeductions).toBe(2340);
    expect(result.estimatedNetRealization).toBe(21660);
    expect(result.effectiveNetPricePerUnit).toBe(2166);
    expect(result.unitConversionApplied).toBeNull();
    expect(result.provenance).toBe('ESTIMATED_CALCULATION');
  });

  it('converts incompatible units (KG -> QUINTAL, TON -> QUINTAL) explicitly', () => {
    expect(convertQuantity(2, 'TON', 'QUINTAL')).toBe(20);
    expect(convertPricePerUnit(24, 'KG', 'QUINTAL')).toBe(2400);

    const result = calculateNetRealization(
      {
        commodityName: 'Onion',
        grade: 'A',
        unit: 'QUINTAL',
        quantity: 10,
        quotedPricePerUnit: 24, // ₹24/KG
        distanceKm: 20,
        transportRatePerKmPerUnit: 2.5,
        loadingUnloadingCost: 0,
        mandiFeePercent: 1.0,
        commissionPercent: 0,
        packagingCost: 0,
      },
      'KG',
    );

    expect(result.grossRevenue).toBe(24000);
    expect(result.unitConversionApplied).toContain('KG');
    expect(result.unitConversionApplied).toContain('QUINTAL');
  });

  it('handles zero distance, zero fees, and decimal precision cleanly', () => {
    const result = calculateNetRealization({
      commodityName: 'Wheat',
      grade: 'FAQ',
      unit: 'QUINTAL',
      quantity: 3.33,
      quotedPricePerUnit: 2410.55,
      distanceKm: 0,
      transportRatePerKmPerUnit: 2.5,
      loadingUnloadingCost: 0,
      mandiFeePercent: 0,
      commissionPercent: 0,
      packagingCost: 0,
    });

    expect(result.grossRevenue).toBe(8027.13);
    expect(result.totalDeductions).toBe(0);
    expect(result.estimatedNetRealization).toBe(8027.13);
    expect(result.effectiveNetPricePerUnit).toBe(2410.55);
  });
});
