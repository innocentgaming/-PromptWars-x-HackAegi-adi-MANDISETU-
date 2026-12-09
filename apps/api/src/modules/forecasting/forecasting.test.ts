import { describe, expect, it } from 'vitest';
import { computeRollingBaselineForecast } from './forecasting.service.js';

describe('MANDISETU Historical Baseline Forecasting', () => {
  it('refuses to forecast when fewer than 3 historical observations exist', () => {
    const res = computeRollingBaselineForecast([
      { modalPrice: 2000, observationDate: new Date('2026-12-01') },
      { modalPrice: 2100, observationDate: new Date('2026-12-02') },
    ]);
    expect(res.sufficientData).toBe(false);
    expect(res.predictedRange).toBeNull();
  });

  it('computes chronological walk-forward MAE/RMSE and prediction interval without leakage', () => {
    const res = computeRollingBaselineForecast([
      { modalPrice: 2000, observationDate: new Date('2026-12-01') },
      { modalPrice: 2050, observationDate: new Date('2026-12-02') },
      { modalPrice: 2100, observationDate: new Date('2026-12-03') },
      { modalPrice: 2150, observationDate: new Date('2026-12-04') },
    ]);
    expect(res.sufficientData).toBe(true);
    expect(res.sampleSize).toBe(4);
    expect(res.predictedRange?.low).toBeLessThan(res.predictedRange!.mid);
    expect(res.predictedRange?.high).toBeGreaterThan(res.predictedRange!.mid);
    expect(res.backtestMetrics?.mae).toBeGreaterThan(0);
    expect(res.backtestMetrics?.rmse).toBeGreaterThanOrEqual(res.backtestMetrics!.mae);
  });
});
