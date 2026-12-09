import type { FastifyInstance } from 'fastify';
import { createSellingRequestSchema, paginationQuerySchema } from '@mandisetu/shared';
import { requireAuth } from '../../lib/auth-guard.js';
import { ForbiddenError, NotFoundError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { ok, paginated } from '../../lib/response.js';

export async function sellingRequestsRoutes(app: FastifyInstance): Promise<void> {
  app.get('/selling-requests', { preHandler: [requireAuth] }, async (request) => {
    const query = paginationQuerySchema.parse(request.query);
    const [items, total] = await Promise.all([
      prisma.sellingRequest.findMany({
        include: { commodity: true, fpo: true, pool: true },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.sellingRequest.count(),
    ]);
    return paginated(items, total, query.page, query.limit, { requestId: request.id });
  });

  app.post('/selling-requests', { preHandler: [requireAuth] }, async (request, reply) => {
    const input = createSellingRequestSchema.parse(request.body);
    const farmer = await prisma.farmerProfile.findUnique({
      where: { userId: request.authUser!.sub },
    });
    if (!farmer) {
      throw new NotFoundError('Farmer profile (create farmer profile before submitting request)');
    }

    const created = await prisma.sellingRequest.create({
      data: {
        farmerId: farmer.id,
        commodityId: input.commodityId,
        grade: input.grade,
        quantity: input.quantity,
        unit: input.unit,
        ...(input.expectedPricePerUnit !== undefined
          ? { expectedPricePerUnit: input.expectedPricePerUnit }
          : {}),
        ...(input.fpoId !== undefined ? { fpoId: input.fpoId } : {}),
        ...(input.notes !== undefined ? { notes: input.notes } : {}),
      },
    });
    return reply.status(201).send(ok(created, { requestId: request.id }));
  });

  app.delete('/selling-requests/:id', { preHandler: [requireAuth] }, async (request) => {
    const { id } = request.params as { id: string };
    const existing = await prisma.sellingRequest.findUnique({
      where: { id },
      include: { farmer: true },
    });
    if (!existing) {
      throw new NotFoundError('Selling request');
    }
    if (existing.farmer.userId !== request.authUser!.sub && request.authUser!.role !== 'ADMIN') {
      throw new ForbiddenError('Only the owning farmer or an admin can cancel this request');
    }

    const updated = await prisma.sellingRequest.update({
      where: { id },
      data: { status: 'CANCELLED' },
    });
    return ok(updated, { requestId: request.id });
  });
}
