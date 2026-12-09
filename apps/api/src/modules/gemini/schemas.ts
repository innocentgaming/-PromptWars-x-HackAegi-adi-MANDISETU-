import { z } from 'zod';
import { SUPPORTED_LOCALES } from '@mandisetu/shared';

export const AI_TASK_TYPES = [
  'PRICE_ANALYSIS',
  'MARKET_COMPARISON',
  'SELLING_RECOMMENDATION',
  'COST_INTERPRETATION',
  'FPO_DISCOVERY',
  'FARMER_ASSISTANT',
  'MULTILINGUAL_SIMPLIFICATION',
] as const;

export type AiTaskType = (typeof AI_TASK_TYPES)[number];

export const explainableInsightOutputSchema = z.object({
  summary: z.string().min(10),
  recommendedAction: z.string().min(5),
  whySuggested: z.string().min(5),
  supportingData: z.array(z.string()).min(1),
  costsConsidered: z.array(z.string()).min(1),
  missingInformation: z.array(z.string()),
  uncertainties: z.array(z.string()).min(1),
  keyTradeoffs: z.array(z.string()),
});

export type ExplainableInsightOutput = z.infer<typeof explainableInsightOutputSchema>;

export const assistantRequestSchema = z.object({
  question: z.string().trim().min(3).max(600),
  locale: z.enum(SUPPORTED_LOCALES).default('en'),
  taskType: z.enum(AI_TASK_TYPES).default('FARMER_ASSISTANT'),
  commodityName: z.string().trim().optional(),
  district: z.string().trim().optional(),
});

export type AssistantRequest = z.infer<typeof assistantRequestSchema>;

export const assistantOutputSchema = z.object({
  answer: z.string().min(10),
  whySuggested: z.string().min(5),
  supportingData: z.array(z.string()),
  costsConsidered: z.array(z.string()),
  missingInformation: z.array(z.string()),
  uncertainties: z.array(z.string()).min(1),
});

export type AssistantOutput = z.infer<typeof assistantOutputSchema>;
