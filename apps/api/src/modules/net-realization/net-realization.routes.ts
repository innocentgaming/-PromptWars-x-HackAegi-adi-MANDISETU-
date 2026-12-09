import type { FastifyInstance } from 'fastify';
import { calculateNetRealization, netRealizationInputSchema } from '@mandisetu/shared';
import { requireAuth } from '../../lib/auth-guard.js';
import { prisma } from '../../lib/prisma.js';
import { ok } from '../../lib/response.js';

export async function netRealizationRoutes(app: FastifyInstance): Promise<void> {
  app.post('/calculate', async (request) => {
    const input = netRealizationInputSchema.parse(request.body);
    const breakdown = calculateNetRealization(input);

    await prisma.sellingCalculation.create({
      data: {
        ...(request.authUser?.sub ? { userId: request.authUser.sub } : {}),
        commodityName: input.commodityName,
        grade: input.grade,
        unit: input.unit,
        quantity: input.quantity,
        quotedPricePerUnit: input.quotedPricePerUnit,
        distanceKm: input.distanceKm,
        grossRevenue: breakdown.grossRevenue,
        totalDeductions: breakdown.totalDeductions,
        estimatedNetRealization: breakdown.estimatedNetRealization,
      },
    });

    return ok(breakdown, {
      provenance: 'ESTIMATED_CALCULATION',
      disclaimer: breakdown.disclaimer,
      requestId: request.id,
    });
  });

  app.get('/history', { preHandler: [requireAuth] }, async (request) => {
    const history = await prisma.sellingCalculation.findMany({
      where: { userId: request.authUser!.sub },
      orderBy: { createdAt: 'desc' },
      take: 25,
    });
    return ok(history, { requestId: request.id });
  });
}
