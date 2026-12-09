import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { paginationQuerySchema } from '@mandisetu/shared';
import { requireAuth } from '../../lib/auth-guard.js';
import { prisma } from '../../lib/prisma.js';
import { ok, paginated } from '../../lib/response.js';
import { offersRoutes } from './offers.routes.js';
import { ORDER_LIFECYCLE_STATES } from './order-lifecycle.js';
import { transitionOrderStatus } from './orders.service.js';
import { sellingRequestsRoutes } from './selling-requests.routes.js';

const updateLifecycleSchema = z.object({
  status: z.enum(ORDER_LIFECYCLE_STATES),
  referenceNo: z.string().max(100).optional(),
  description: z.string().max(300).optional(),
  actualRealization: z.number().nonnegative().optional(),
  paymentVerified: z.boolean().optional(),
});

export async function ordersRoutes(app: FastifyInstance): Promise<void> {
  await app.register(sellingRequestsRoutes);
  await app.register(offersRoutes);

  app.get('/', { preHandler: [requireAuth] }, async (request) => {
    const query = paginationQuerySchema.parse(request.query);
    const where =
      request.authUser!.role === 'ADMIN'
        ? {}
        : {
            OR: [
              { buyer: { userId: request.authUser!.sub } },
              { sellingRequest: { farmer: { userId: request.authUser!.sub } } },
              { pool: { fpo: { adminUserId: request.authUser!.sub } } },
            ],
          };

    const [items, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: {
          buyer: { select: { id: true, businessName: true, verificationStatus: true } },
          market: { select: { id: true, name: true, district: true } },
          transactions: { orderBy: { recordedAt: 'asc' } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.order.count({ where }),
    ]);
    return paginated(items, total, query.page, query.limit, { requestId: request.id });
  });

  app.patch('/:id/status', { preHandler: [requireAuth] }, async (request) => {
    const { id } = request.params as { id: string };
    const input = updateLifecycleSchema.parse(request.body);

    const updated = await transitionOrderStatus({
      orderId: id,
      actorUserId: request.authUser!.sub,
      actorRole: request.authUser!.role,
      status: input.status,
      referenceNo: input.referenceNo,
      description: input.description,
      actualRealization: input.actualRealization,
      paymentVerified: input.paymentVerified,
    });

    return ok(updated, { requestId: request.id });
  });
}
