import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { requireAuth } from '../../lib/auth-guard.js';
import { ForbiddenError, NotFoundError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { ok } from '../../lib/response.js';

const addEventSchema = z.object({
  eventType: z.string().min(2).max(60),
  description: z.string().min(2).max(300),
  amount: z.number().nonnegative().optional(),
  referenceNo: z.string().max(100).optional(),
});

async function assertOrderAccess(orderId: string, userId: string, role: string): Promise<void> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      buyer: { select: { userId: true } },
      sellingRequest: { include: { farmer: { select: { userId: true } } } },
      pool: { include: { fpo: { select: { adminUserId: true } } } },
    },
  });
  if (!order) {
    throw new NotFoundError('Order');
  }
  const isParticipant =
    role === 'ADMIN' ||
    order.buyer.userId === userId ||
    order.sellingRequest?.farmer.userId === userId ||
    order.pool?.fpo.adminUserId === userId;

  if (!isParticipant) {
    throw new ForbiddenError('You are not authorized to access transactions for this order');
  }
}

export async function transactionsRoutes(app: FastifyInstance): Promise<void> {
  app.get('/order/:orderId', { preHandler: [requireAuth] }, async (request) => {
    const { orderId } = request.params as { orderId: string };
    await assertOrderAccess(orderId, request.authUser!.sub, request.authUser!.role);

    const events = await prisma.transactionEvent.findMany({
      where: { orderId },
      orderBy: { recordedAt: 'asc' },
    });
    return ok(events, { requestId: request.id });
  });

  app.post('/order/:orderId/events', { preHandler: [requireAuth] }, async (request, reply) => {
    const { orderId } = request.params as { orderId: string };
    const input = addEventSchema.parse(request.body);
    await assertOrderAccess(orderId, request.authUser!.sub, request.authUser!.role);

    const created = await prisma.transactionEvent.create({
      data: {
        orderId,
        eventType: input.eventType,
        description: input.description,
        ...(input.amount !== undefined ? { amount: input.amount } : {}),
        ...(input.referenceNo !== undefined ? { referenceNo: input.referenceNo } : {}),
      },
    });
    return reply.status(201).send(ok(created, { requestId: request.id }));
  });
}
