const FORBIDDEN_GUARANTEE_PATTERNS = [
  /guaranteed\s+(profit|price|return|income)/i,
  /100%\s+(certain|sure|guaranteed)/i,
  /assured\s+(profit|return)/i,
  /will\s+definitely\s+(rise|increase|sell\s+at)/i,
];

export interface SafeguardCheckResult {
  safe: boolean;
  violations: string[];
}

/**
 * Validates AI-generated text against hallucination & guarantee safeguards.
 */
export function validateSafeguards(text: string): SafeguardCheckResult {
  const violations: string[] = [];

  for (const pattern of FORBIDDEN_GUARANTEE_PATTERNS) {
    if (pattern.test(text)) {
      violations.push(`Forbidden guarantee phrasing matched: ${pattern.source}`);
    }
  }

  return {
    safe: violations.length === 0,
    violations,
  };
}

export function computeDataFreshnessLabel(isoDate: string): {
  ageDays: number;
  freshness: 'FRESH' | 'RECENT' | 'STALE';
} {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return { ageDays: 999, freshness: 'STALE' };
  }
  const ageDays = Math.max(0, Math.floor((Date.now() - parsed.getTime()) / (1000 * 60 * 60 * 24)));
  if (ageDays <= 1) return { ageDays, freshness: 'FRESH' };
  if (ageDays <= 7) return { ageDays, freshness: 'RECENT' };
  return { ageDays, freshness: 'STALE' };
}
