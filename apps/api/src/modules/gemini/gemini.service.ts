import { GoogleGenAI } from '@google/genai';
import type { GeminiInsightRequest } from '@mandisetu/shared';
import { env } from '../../config/env.js';
import { logger } from '../../lib/logger.js';
import { prisma } from '../../lib/prisma.js';
import { buildGroundedPrompt } from './prompts.js';
import { computeDataFreshnessLabel, validateSafeguards } from './safeguards.js';
import {
  type AiTaskType,
  type AssistantOutput,
  type AssistantRequest,
  type ExplainableInsightOutput,
  assistantOutputSchema,
  explainableInsightOutputSchema,
} from './schemas.js';

export interface GeminiAdvisoryResult extends ExplainableInsightOutput {
  disclaimer: string;
  modelName: string;
  isFallback: boolean;
  provenance: 'AI_ADVISORY';
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
    latencyMs: number;
  };
}

export interface GeminiAssistantResult extends AssistantOutput {
  disclaimer: string;
  modelName: string;
  isFallback: boolean;
  provenance: 'AI_ADVISORY';
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
    latencyMs: number;
  };
}

const GEMINI_TIMEOUT_MS = 45_000;
const GEMINI_MAX_RETRIES = 2;

const LOCALIZED_DISCLAIMER: Record<string, string> = {
  en: 'AI Advisory: Based on available verified records and deterministic cost estimates. Not a guaranteed price or profit.',
  hi: 'AI सलाह: यह केवल उपलब्ध सत्यापित मंडी डेटा और अनुमानित खर्च पर आधारित है। यह किसी निश्चित भाव या लाभ की गारंटी नहीं है।',
  mr: 'AI सल्ला: हा केवळ उपलब्ध सत्यापित मंडी डेटा आणि अंदाजित खर्चावर आधारित आहे. ही निश्चित दर किंवा नफ्याची हमी नाही.',
  kn: 'AI ಸಲಹೆ: ಲಭ್ಯವಿರುವ ಪರಿಶೀಲಿಸಿದ ಮಾಹಿತಿ ಮತ್ತು ಅಂದಾಜು ವೆಚ್ಚದ ಆಧಾರದ ಮೇಲೆ ಮಾತ್ರ. ಇದು ಖಾತ್ರಿ ಬೆಲೆ ಅಥವಾ ಲಾಭವಲ್ಲ.',
};

async function callGeminiWithRetry(prompt: string): Promise<{
  text: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  latencyMs: number;
}> {
  const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  const startedAt = Date.now();
  let lastError: unknown;

  for (let attempt = 1; attempt <= GEMINI_MAX_RETRIES; attempt++) {
    try {
      const response = await Promise.race([
        ai.models.generateContent({
          model: env.GEMINI_MODEL,
          contents: prompt,
          config: { responseMimeType: 'application/json' },
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Gemini API request timed out')), GEMINI_TIMEOUT_MS),
        ),
      ]);

      const latencyMs = Date.now() - startedAt;
      const usage = response.usageMetadata;

      return {
        text: response.text ?? '{}',
        promptTokens: usage?.promptTokenCount ?? 0,
        completionTokens: usage?.candidatesTokenCount ?? 0,
        totalTokens: usage?.totalTokenCount ?? 0,
        latencyMs,
      };
    } catch (err) {
      lastError = err;
      logger.warn({ err, attempt }, 'Gemini API call failed; evaluating retry');
      if (attempt < GEMINI_MAX_RETRIES) {
        await new Promise((r) => setTimeout(r, 300 * attempt));
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Gemini API unavailable');
}

function buildDeterministicInsight(input: GeminiInsightRequest): ExplainableInsightOutput {
  const sorted = [...input.comparisons].sort(
    (a, b) => b.estimatedNetRealization - a.estimatedNetRealization,
  );
  const top = sorted[0]!;
  const freshness = computeDataFreshnessLabel(top.priceDate);
  const missingInformation: string[] = [];

  if (freshness.freshness === 'STALE') {
    missingInformation.push(
      `Latest observation for ${top.marketName} is ${freshness.ageDays} days old; today's live auction rate is missing.`,
    );
  }
  missingInformation.push(
    'Exact farm-to-mandi road freight quote and produce moisture/grade inspection at arrival.',
  );

  const summaries: Record<string, string> = {
    en: `For ${input.quantity} ${input.unit} of ${input.commodityName} (Grade ${input.grade}), ${top.marketName} (${top.district}) shows the highest estimated net realization of ₹${top.estimatedNetRealization.toLocaleString('en-IN')} based on a verified modal price of ₹${top.verifiedPricePerUnit}/${input.unit}.`,
    hi: `${input.quantity} ${input.unit} ${input.commodityName} (ग्रेड ${input.grade}) के लिए ${top.marketName} (${top.district}) में सत्यापित भाव ₹${top.verifiedPricePerUnit}/${input.unit} के आधार पर अनुमानित शुद्ध आय ₹${top.estimatedNetRealization.toLocaleString('en-IN')} सबसे अधिक है।`,
    mr: `${input.quantity} ${input.unit} ${input.commodityName} (प्रत ${input.grade}) साठी ${top.marketName} (${top.district}) येथे सत्यापित दर ₹${top.verifiedPricePerUnit}/${input.unit} नुसार अंदाजित निव्वळ उत्पन्न ₹${top.estimatedNetRealization.toLocaleString('en-IN')} सर्वाधिक आहे.`,
  };

  return {
    summary: summaries[input.locale] ?? summaries.en!,
    recommendedAction: `Verify today's arrival rate at ${top.marketName} and compare FPO bulk transport options before dispatch.`,
    whySuggested: `${top.marketName} yields the highest deterministic net realization after deducting distance-based transport and mandi fees, even when other markets show different gross prices.`,
    supportingData: sorted.slice(0, 3).map((m) => {
      const f = computeDataFreshnessLabel(m.priceDate);
      return `${m.marketName} (${m.district}): Verified modal price ₹${m.verifiedPricePerUnit}/${input.unit} on ${m.priceDate} [${f.freshness}]`;
    }),
    costsConsidered: [
      `Transport distance (${top.distanceKm} km assumed)`,
      'Mandi fee % and commission %',
      'Loading, unloading, and packaging assumptions',
    ],
    missingInformation,
    uncertainties: [
      'Spot auction prices fluctuate daily based on mandi arrivals and moisture content.',
      'Actual transport rates vary by vehicle availability and fuel cost.',
    ],
    keyTradeoffs: sorted
      .slice(0, 3)
      .map(
        (m) =>
          `${m.marketName}: ₹${m.verifiedPricePerUnit}/${input.unit} gross vs. ₹${m.estimatedNetRealization.toLocaleString('en-IN')} est. net (${m.distanceKm} km)`,
      ),
  };
}

export async function generateMarketInsight(
  input: GeminiInsightRequest,
  userId?: string,
  taskType: AiTaskType = 'MARKET_COMPARISON',
): Promise<GeminiAdvisoryResult> {
  const startedAt = Date.now();
  const disclaimer = LOCALIZED_DISCLAIMER[input.locale] ?? LOCALIZED_DISCLAIMER.en!;
  const fallbackData = buildDeterministicInsight(input);

  const enrichedComparisons = input.comparisons.map((c) => ({
    ...c,
    ...computeDataFreshnessLabel(c.priceDate),
  }));

  let output: ExplainableInsightOutput = fallbackData;
  let modelName = 'deterministic-fallback';
  let isFallback = true;
  let promptTokens = 0;
  let completionTokens = 0;
  let totalTokens = 0;
  let latencyMs = Date.now() - startedAt;

  if (env.GEMINI_API_KEY && env.NODE_ENV !== 'test') {
    const prompt = buildGroundedPrompt({
      taskType,
      locale: input.locale,
      contextJson: JSON.stringify({
        commodityName: input.commodityName,
        grade: input.grade,
        quantity: input.quantity,
        unit: input.unit,
        farmerDistrict: input.farmerDistrict,
        comparisons: enrichedComparisons,
        outputSchemaHint: {
          summary: 'string',
          recommendedAction: 'string',
          whySuggested: 'string',
          supportingData: ['string'],
          costsConsidered: ['string'],
          missingInformation: ['string'],
          uncertainties: ['string'],
          keyTradeoffs: ['string'],
        },
      }),
    });

    try {
      const res = await callGeminiWithRetry(prompt);
      const parsed = explainableInsightOutputSchema.parse(JSON.parse(res.text));
      const safeguard = validateSafeguards(
        `${parsed.summary} ${parsed.recommendedAction} ${parsed.whySuggested}`,
      );

      if (!safeguard.safe) {
        logger.warn({ violations: safeguard.violations }, 'Gemini output failed safeguard check');
      } else {
        output = parsed;
        modelName = env.GEMINI_MODEL;
        isFallback = false;
      }

      promptTokens = res.promptTokens;
      completionTokens = res.completionTokens;
      totalTokens = res.totalTokens;
      latencyMs = res.latencyMs;
    } catch (err) {
      logger.warn({ err }, 'Falling back to deterministic insight');
      latencyMs = Date.now() - startedAt;
    }
  }

  await prisma.aiAdvisoryLog.create({
    data: {
      ...(userId ? { userId } : {}),
      taskType,
      locale: input.locale,
      promptSummary: `${input.commodityName} (${input.grade}) x ${input.quantity} ${input.unit} from ${input.farmerDistrict}`,
      responseText: output.summary,
      modelName,
      promptTokens,
      completionTokens,
      totalTokens,
      latencyMs,
      isFallback,
    },
  });

  return {
    ...output,
    disclaimer,
    modelName,
    isFallback,
    provenance: 'AI_ADVISORY',
    usage: { promptTokens, completionTokens, totalTokens, latencyMs },
  };
}

export async function answerFarmerQuestion(
  input: AssistantRequest,
  userId?: string,
): Promise<GeminiAssistantResult> {
  const startedAt = Date.now();
  const disclaimer = LOCALIZED_DISCLAIMER[input.locale] ?? LOCALIZED_DISCLAIMER.en!;

  const [prices, fpos, buyers] = await Promise.all([
    prisma.marketPrice.findMany({
      where: input.commodityName ? { commodity: { name: { contains: input.commodityName } } } : {},
      include: { market: true, commodity: true },
      orderBy: { observationDate: 'desc' },
      take: 6,
    }),
    prisma.fpo.findMany({
      where: input.district ? { district: { contains: input.district } } : {},
      take: 5,
    }),
    prisma.buyerProfile.findMany({
      where: { verificationStatus: 'VERIFIED' },
      select: { businessName: true, district: true, state: true },
      take: 5,
    }),
  ]);

  const supportingData = prices.map(
    (p) =>
      `${p.commodity.name} (${p.grade}) at ${p.market.name} (${p.market.district}): ₹${p.modalPrice}/${p.unit} on ${p.observationDate.toISOString().slice(0, 10)} [${p.sourceName}]`,
  );

  const fallbackAnswer: AssistantOutput = {
    answer:
      prices.length > 0
        ? `Based on ${prices.length} verified market record(s), ${prices[0]!.commodity.name} at ${prices[0]!.market.name} has a modal price of ₹${prices[0]!.modalPrice}/${prices[0]!.unit}. There are ${fpos.length} FPO(s) and ${buyers.length} verified buyer(s) in our registry.`
        : 'No matching verified market prices were found in the database for your query. Please check the Commodity or Market directory.',
    whySuggested:
      'Response is grounded strictly in current database records for verified mandi prices, FPOs, and verified buyers.',
    supportingData:
      supportingData.length > 0 ? supportingData : ['No matching market price records found'],
    costsConsidered: ['Transport freight', 'Mandi fee %', 'Loading and handling charges'],
    missingInformation: [
      'Your exact farm-to-mandi distance and produce moisture grade',
      ...(prices.length === 0 ? ['Verified market price record for requested commodity'] : []),
    ],
    uncertainties: ['Daily mandi arrivals and buyer demand can change spot auction prices.'],
  };

  let output = fallbackAnswer;
  let modelName = 'deterministic-fallback';
  let isFallback = true;
  let promptTokens = 0;
  let completionTokens = 0;
  let totalTokens = 0;
  let latencyMs = Date.now() - startedAt;

  if (env.GEMINI_API_KEY && env.NODE_ENV !== 'test') {
    const prompt = buildGroundedPrompt({
      taskType: input.taskType,
      locale: input.locale,
      userQuestion: input.question,
      contextJson: JSON.stringify({
        verifiedMarketPrices: supportingData,
        fpos: fpos.map((f) => `${f.name} (${f.district}, ${f.state})`),
        verifiedBuyers: buyers.map((b) => `${b.businessName} (${b.district}, ${b.state})`),
        outputSchemaHint: {
          answer: 'string',
          whySuggested: 'string',
          supportingData: ['string'],
          costsConsidered: ['string'],
          missingInformation: ['string'],
          uncertainties: ['string'],
        },
      }),
    });

    try {
      const res = await callGeminiWithRetry(prompt);
      const parsed = assistantOutputSchema.parse(JSON.parse(res.text));
      const safeguard = validateSafeguards(`${parsed.answer} ${parsed.whySuggested}`);
      if (safeguard.safe) {
        output = parsed;
        modelName = env.GEMINI_MODEL;
        isFallback = false;
      }
      promptTokens = res.promptTokens;
      completionTokens = res.completionTokens;
      totalTokens = res.totalTokens;
      latencyMs = res.latencyMs;
    } catch (err) {
      logger.warn({ err }, 'Gemini assistant falling back to deterministic response');
      latencyMs = Date.now() - startedAt;
    }
  }

  await prisma.aiAdvisoryLog.create({
    data: {
      ...(userId ? { userId } : {}),
      taskType: input.taskType,
      locale: input.locale,
      promptSummary: input.question.slice(0, 200),
      responseText: output.answer,
      modelName,
      promptTokens,
      completionTokens,
      totalTokens,
      latencyMs,
      isFallback,
    },
  });

  return {
    ...output,
    disclaimer,
    modelName,
    isFallback,
    provenance: 'AI_ADVISORY',
    usage: { promptTokens, completionTokens, totalTokens, latencyMs },
  };
}

export async function compareBuyerOffersWithAi(
  input: {
    commodityName: string;
    totalQuantity: number;
    unit: string;
    locale: string;
    offers: Array<{
      buyerName: string;
      offeredPricePerUnit: number;
      quantity: number;
      applicableCosts: number;
      deliveryConditions?: string | undefined;
    }>;
  },
  userId?: string,
) {
  const disclaimer = LOCALIZED_DISCLAIMER[input.locale] ?? LOCALIZED_DISCLAIMER.en!;

  const evaluated = input.offers
    .map((o) => {
      const gross = Math.round(o.offeredPricePerUnit * o.quantity * 100) / 100;
      const estimatedNet = Math.round((gross - o.applicableCosts) * 100) / 100;
      return { ...o, gross, estimatedNet };
    })
    .sort((a, b) => b.estimatedNet - a.estimatedNet);

  const top = evaluated[0]!;
  const missingInformation = evaluated
    .filter((o) => !o.deliveryConditions)
    .map((o) => `${o.buyerName}: delivery & unloading responsibility not specified.`);

  const summary = `Across ${evaluated.length} buyer offer(s) for ${input.totalQuantity} ${input.unit} of ${input.commodityName}, ${top.buyerName} offers the highest estimated net realization of ₹${top.estimatedNet.toLocaleString('en-IN')} (₹${top.offeredPricePerUnit}/${input.unit} less ₹${top.applicableCosts} costs). Collective pooling enables bulk negotiation across larger lots.`;

  await prisma.aiAdvisoryLog.create({
    data: {
      ...(userId ? { userId } : {}),
      taskType: 'FPO_DISCOVERY',
      locale: input.locale,
      promptSummary: `Compare ${evaluated.length} offers for ${input.commodityName}`,
      responseText: summary,
      modelName: 'deterministic-fallback',
      isFallback: true,
    },
  });

  return {
    summary,
    rankedOffers: evaluated,
    bulkAdvantageNote:
      'Pooling individual farmer lots into an FPO collective lot reduces per-unit logistics friction and attracts verified institutional buyers.',
    missingInformation,
    disclaimer,
    provenance: 'AI_ADVISORY' as const,
  };
}
