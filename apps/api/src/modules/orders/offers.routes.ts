import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { createOfferSchema, paginationQuerySchema } from '@mandisetu/shared';
import { requireAuth, requireRole } from '../../lib/auth-guard.js';
import { AppError, ForbiddenError, NotFoundError } from '../../lib/errors.js';
import { withIdempotency } from '../../lib/idempotency.js';
import { prisma } from '../../lib/prisma.js';
import { ok, paginated } from '../../lib/response.js';
import { acceptOfferAndCreateOrder } from './orders.service.js';

const extendedCreateOfferSchema = createOfferSchema.extend({
  grade: z.enum(['A', 'B', 'C', 'FAQ']).default('A'),
  deliveryConditions: z.string().max(300).optional(),
  validUntil: z.coerce.date().optional(),
  applicableCosts: z.number().nonnegative().default(0),
});

export async function offersRoutes(app: FastifyInstance): Promise<void> {
  app.get('/offers', { preHandler: [requireAuth] }, async (request) => {
    const query = paginationQuerySchema.parse(request.query);
    const [items, total] = await Promise.all([
      prisma.buyerOffer.findMany({
        include: {
          buyer: { select: { id: true, businessName: true, verificationStatus: true } },
          sellingRequest: {
            include: { commodity: { select: { id: true, name: true } } },
          },
          pool: {
            include: {
              commodity: { select: { id: true, name: true } },
              fpo: { select: { id: true, name: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.buyerOffer.count(),
    ]);
    return paginated(items, total, query.page, query.limit, { requestId: request.id });
  });

  app.post('/offers', { preHandler: [requireRole('BUYER', 'ADMIN')] }, async (request, reply) => {
    const input = extendedCreateOfferSchema.parse(request.body);
    if (!input.sellingRequestId && !input.poolId) {
      throw new AppError('Either sellingRequestId or poolId must be provided', 400, 'BAD_REQUEST');
    }

    const buyer = await prisma.buyerProfile.findUnique({
      where: { userId: request.authUser!.sub },
    });
    if (!buyer) {
      throw new NotFoundError('Buyer profile');
    }
    if (buyer.verificationStatus !== 'VERIFIED') {
      throw new ForbiddenError('Only verified buyers can submit offers');
    }

    const offer = await prisma.buyerOffer.create({
      data: {
        buyerId: buyer.id,
        grade: input.grade,
        offeredPricePerUnit: input.offeredPricePerUnit,
        quantity: input.quantity,
        unit: input.unit,
        applicableCosts: input.applicableCosts,
        ...(input.sellingRequestId !== undefined
          ? { sellingRequestId: input.sellingRequestId }
          : {}),
        ...(input.poolId !== undefined ? { poolId: input.poolId } : {}),
        ...(input.deliveryConditions !== undefined
          ? { deliveryConditions: input.deliveryConditions }
          : {}),
        ...(input.validUntil !== undefined ? { validUntil: input.validUntil } : {}),
        ...(input.notes !== undefined ? { notes: input.notes } : {}),
      },
    });

    return reply.status(201).send(ok(offer, { requestId: request.id }));
  });

  app.post('/offers/:offerId/reject', { preHandler: [requireAuth] }, async (request) => {
    const { offerId } = request.params as { offerId: string };
    const offer = await prisma.buyerOffer.findUnique({
      where: { id: offerId },
      include: {
        sellingRequest: { include: { farmer: true } },
        pool: { include: { fpo: true } },
      },
    });
    if (!offer) throw new NotFoundError('Buyer offer');

    const isOwnerFarmer = offer.sellingRequest?.farmer.userId === request.authUser!.sub;
    const isPoolFpoAdmin = offer.pool?.fpo.adminUserId === request.authUser!.sub;
    if (!isOwnerFarmer && !isPoolFpoAdmin && request.authUser!.role !== 'ADMIN') {
      throw new ForbiddenError('Not authorized to reject this offer');
    }

    const updated = await prisma.buyerOffer.update({
      where: { id: offerId },
      data: { status: 'REJECTED' },
    });
    return ok(updated, { requestId: request.id });
  });

  app.post('/offers/:offerId/accept', { preHandler: [requireAuth] }, async (request, reply) => {
    const { offerId } = request.params as { offerId: string };

    return withIdempotency(request, reply, `accept-offer:${offerId}`, async () => {
      const order = await acceptOfferAndCreateOrder(
        offerId,
        request.authUser!.sub,
        request.authUser!.role,
      );
      return { statusCode: 201, body: ok(order, { requestId: request.id }) };
    });
  });
}
