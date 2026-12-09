export interface HistoricalPoint {
  modalPrice: number;
  observationDate: Date;
}

export interface ForecastResult {
  sufficientData: boolean;
  sampleSize: number;
  modelVersion: string;
  horizonDays: number;
  predictedRange: { low: number; mid: number; high: number } | null;
  backtestMetrics: { mae: number; rmse: number } | null;
  trainingDateRange: { from: string; to: string } | null;
  disclaimer: string;
}

/**
 * Chronological rolling-average baseline forecast with walk-forward backtest.
 * Never mixes future observations into training; refuses to forecast if < 3 points.
 */
export function computeRollingBaselineForecast(
  chronologicalPoints: HistoricalPoint[],
  horizonDays = 7,
): ForecastResult {
  const n = chronologicalPoints.length;
  if (n < 3) {
    return {
      sufficientData: false,
      sampleSize: n,
      modelVersion: 'rolling-baseline-v1',
      horizonDays,
      predictedRange: null,
      backtestMetrics: null,
      trainingDateRange: null,
      disclaimer:
        'Insufficient historical observations (minimum 3 required) to generate a reliable baseline forecast.',
    };
  }

  // Chronological walk-forward evaluation: predict point i from rolling window [max(0, i-7)..i)
  const errors: number[] = [];
  for (let i = 1; i < n; i++) {
    const windowStart = Math.max(0, i - 7);
    const windowSlice = chronologicalPoints.slice(windowStart, i);
    const pred = windowSlice.reduce((s, p) => s + p.modalPrice, 0) / windowSlice.length;
    errors.push(chronologicalPoints[i]!.modalPrice - pred);
  }

  const mae = Math.round((errors.reduce((s, e) => s + Math.abs(e), 0) / errors.length) * 100) / 100;
  const rmse =
    Math.round(Math.sqrt(errors.reduce((s, e) => s + e * e, 0) / errors.length) * 100) / 100;

  const recentWindow = chronologicalPoints.slice(Math.max(0, n - 7));
  const mid =
    Math.round((recentWindow.reduce((s, p) => s + p.modalPrice, 0) / recentWindow.length) * 100) /
    100;
  const band = Math.max(mae, mid * 0.05);

  return {
    sufficientData: true,
    sampleSize: n,
    modelVersion: 'rolling-baseline-v1',
    horizonDays,
    predictedRange: {
      low: Math.max(0, Math.round((mid - band) * 100) / 100),
      mid,
      high: Math.round((mid + band) * 100) / 100,
    },
    backtestMetrics: { mae, rmse },
    trainingDateRange: {
      from: chronologicalPoints[0]!.observationDate.toISOString().slice(0, 10),
      to: chronologicalPoints[n - 1]!.observationDate.toISOString().slice(0, 10),
    },
    disclaimer:
      'Experimental baseline forecast using historical rolling average. Not a guaranteed future mandi price.',
  };
}
