export interface RankingInput {
  estimatedNetRealization: number;
  maxNetRealizationAcrossMarkets: number;
  ageDays: number;
  isVerified: boolean;
  isOfficialSource: boolean;
  distanceKm: number;
  hasExactCoordinates: boolean;
  hasMissingHandlingCharges: boolean;
}

export interface RankingBreakdown {
  netRealizationScore: number; // 0..100 (weight 50%)
  freshnessScore: number; // 0..100 (weight 20%)
  reliabilityScore: number; // 0..100 (weight 15%)
  logisticsScore: number; // 0..100 (weight 15%)
  compositeScore: number; // 0..100
  isUncertain: boolean;
  missingDataFlags: string[];
}

export function computeOpportunityRanking(input: RankingInput): RankingBreakdown {
  const netRealizationScore =
    input.maxNetRealizationAcrossMarkets > 0
      ? Math.max(
          0,
          Math.min(
            100,
            (input.estimatedNetRealization / input.maxNetRealizationAcrossMarkets) * 100,
          ),
        )
      : 0;

  const freshnessScore = input.ageDays <= 1 ? 100 : input.ageDays <= 7 ? 70 : 30;
  const reliabilityScore = input.isVerified ? (input.isOfficialSource ? 100 : 75) : 35;
  const logisticsScore = Math.max(10, Math.min(100, 100 - input.distanceKm * 0.3));

  const compositeScore =
    Math.round(
      (netRealizationScore * 0.5 +
        freshnessScore * 0.2 +
        reliabilityScore * 0.15 +
        logisticsScore * 0.15) *
        10,
    ) / 10;

  const missingDataFlags: string[] = [];
  if (input.ageDays > 7) {
    missingDataFlags.push(`Stale price observation (${input.ageDays} days old)`);
  }
  if (!input.hasExactCoordinates) {
    missingDataFlags.push('Assumed road distance (exact farm/market coordinates missing)');
  }
  if (input.hasMissingHandlingCharges) {
    missingDataFlags.push('Default handling charge assumed');
  }
  if (!input.isVerified) {
    missingDataFlags.push('Unverified price observation');
  }

  return {
    netRealizationScore: Math.round(netRealizationScore * 10) / 10,
    freshnessScore,
    reliabilityScore,
    logisticsScore: Math.round(logisticsScore * 10) / 10,
    compositeScore,
    isUncertain: missingDataFlags.length > 0,
    missingDataFlags,
  };
}
