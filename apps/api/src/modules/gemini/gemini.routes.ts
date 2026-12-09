import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { SUPPORTED_LOCALES, geminiInsightRequestSchema } from '@mandisetu/shared';
import { env } from '../../config/env.js';
import { requireRole } from '../../lib/auth-guard.js';
import { prisma } from '../../lib/prisma.js';
import { ok } from '../../lib/response.js';
import {
  answerFarmerQuestion,
  compareBuyerOffersWithAi,
  generateMarketInsight,
} from './gemini.service.js';
import { assistantRequestSchema } from './schemas.js';

const compareOffersRequestSchema = z.object({
  commodityName: z.string().min(1),
  totalQuantity: z.number().positive(),
  unit: z.string().default('QUINTAL'),
  locale: z.enum(SUPPORTED_LOCALES).default('en'),
  offers: z
    .array(
      z.object({
        buyerName: z.string(),
        offeredPricePerUnit: z.number().positive(),
        quantity: z.number().positive(),
        applicableCosts: z.number().nonnegative().default(0),
        deliveryConditions: z.string().optional(),
      }),
    )
    .min(1),
});

export async function geminiRoutes(app: FastifyInstance): Promise<void> {
  const aiRateLimit = {
    config: {
      rateLimit: {
        max: env.NODE_ENV === 'test' ? 500 : 20,
        timeWindow: '1 minute',
      },
    },
  };

  app.post('/insights', aiRateLimit, async (request) => {
    const input = geminiInsightRequestSchema.parse(request.body);
    const insight = await generateMarketInsight(input, request.authUser?.sub);

    return ok(insight, {
      provenance: 'AI_ADVISORY',
      disclaimer: insight.disclaimer,
      requestId: request.id,
    });
  });

  app.post('/assist', aiRateLimit, async (request) => {
    const input = assistantRequestSchema.parse(request.body);
    const answer = await answerFarmerQuestion(input, request.authUser?.sub);

    return ok(answer, {
      provenance: 'AI_ADVISORY',
      disclaimer: answer.disclaimer,
      requestId: request.id,
    });
  });

  app.post('/compare-offers', aiRateLimit, async (request) => {
    const input = compareOffersRequestSchema.parse(request.body);
    const comparison = await compareBuyerOffersWithAi(input, request.authUser?.sub);

    return ok(comparison, {
      provenance: 'AI_ADVISORY',
      disclaimer: comparison.disclaimer,
      requestId: request.id,
    });
  });

  app.get('/usage', { preHandler: [requireRole('ADMIN')] }, async (request) => {
    const stats = await prisma.aiAdvisoryLog.aggregate({
      _count: { id: true },
      _sum: { promptTokens: true, completionTokens: true, totalTokens: true },
      _avg: { latencyMs: true },
    });
    return ok(stats, { requestId: request.id });
  });
}
