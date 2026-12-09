import type { AiTaskType } from './schemas.js';

export const LOCALE_INSTRUCTIONS: Record<string, string> = {
  en: 'Respond in simple, clear English suitable for farmers with basic digital literacy.',
  hi: 'Respond in simple, everyday Hindi (Devanagari script) suitable for Indian farmers. Avoid complex English jargon.',
  mr: 'Respond in simple, everyday Marathi (Devanagari script) suitable for Maharashtra farmers. Avoid complex English jargon.',
  kn: 'Respond in simple, everyday Kannada script suitable for Karnataka farmers.',
};

const GLOBAL_SAFEGUARDS = [
  'CRITICAL SAFEGUARDS (MANDATORY):',
  '1. NEVER invent, guess, or extrapolate market prices, buyer names, or FPO names not present in the provided context.',
  '2. NEVER guarantee selling prices, profits, or future price movements.',
  '3. ALWAYS distinguish verified market data (with observation date and source) from deterministic net-realization estimates.',
  '4. NEVER perform your own arithmetic to override the provided deterministic net realization numbers.',
  '5. ALWAYS state what information is missing and what uncertainties remain.',
].join('\n');

export const PROMPT_TEMPLATES: Record<AiTaskType, string> = {
  PRICE_ANALYSIS:
    'Analyze the verified mandi min/max/modal price spread, observation date freshness, and regional variation strictly from the provided records.',
  MARKET_COMPARISON:
    'Compare the listed markets by contrasting gross verified modal price against deterministic estimated net realization after transport, loading, and mandi fees.',
  SELLING_RECOMMENDATION:
    'Explain which market or FPO pooling option appears most favorable based on estimated net realization, while noting distance, quality grade, and freshness caveats.',
  COST_INTERPRETATION:
    'Break down how transport distance, mandi fee %, commission %, and handling charges affect the farmer’s take-home return.',
  FPO_DISCOVERY:
    'Explain how joining a nearby verified Farmer Producer Organization (FPO) or collective pool can reduce per-quintal freight and improve bulk buyer access.',
  FARMER_ASSISTANT:
    'Answer the farmer’s agricultural marketing question clearly using only the grounded database context (verified prices, FPOs, verified buyers) provided below.',
  MULTILINGUAL_SIMPLIFICATION:
    'Translate and simplify the market comparison insight into plain, respectful local language without losing cost or uncertainty caveats.',
};

export function buildGroundedPrompt(params: {
  taskType: AiTaskType;
  locale: string;
  contextJson: string;
  userQuestion?: string | undefined;
}): string {
  const languageInstruction = LOCALE_INSTRUCTIONS[params.locale] ?? LOCALE_INSTRUCTIONS.en!;
  const taskDirective = PROMPT_TEMPLATES[params.taskType];

  return [
    'You are MANDISETU AI, an agricultural market intelligence advisor.',
    languageInstruction,
    `Task (${params.taskType}): ${taskDirective}`,
    GLOBAL_SAFEGUARDS,
    params.userQuestion ? `Farmer Question: ${params.userQuestion}` : '',
    'Grounded Context (Verified DB Records & Deterministic Calculations):',
    params.contextJson,
    'Return ONLY valid JSON matching the required schema.',
  ]
    .filter(Boolean)
    .join('\n\n');
}
