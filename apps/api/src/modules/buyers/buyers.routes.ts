import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { paginationQuerySchema } from '@mandisetu/shared';
import { recordAuditLog } from '../../lib/audit.js';
import { requireAuth, requireRole } from '../../lib/auth-guard.js';
import { NotFoundError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { ok, paginated } from '../../lib/response.js';

const upsertBuyerSchema = z.object({
  businessName: z.string().min(2).max(150),
  gstNumber: z.string().max(20).optional(),
  licenseNumber: z.string().max(50).optional(),
  district: z.string().min(2).max(100),
  state: z.string().min(2).max(100),
});

const verifyBuyerSchema = z.object({
  decision: z.enum(['VERIFIED', 'REJECTED']).default('VERIFIED'),
  documentRef: z.string().max(120).optional(),
  notes: z.string().max(400).optional(),
});

const buyerRequirementSchema = z.object({
  commodityId: z.string().min(1),
  requiredGrade: z.enum(['A', 'B', 'C', 'FAQ']).default('A'),
  minQuantity: z.number().positive(),
  maxQuantity: z.number().positive().optional(),
  unit: z.enum(['QUINTAL', 'KG', 'TON']).default('QUINTAL'),
  deliveryDistrict: z.string().min(2).max(100),
  deliveryState: z.string().min(2).max(100),
  deliveryPreferences: z.string().max(300).optional(),
});

export async function buyersRoutes(app: FastifyInstance): Promise<void> {
  app.get('/verified', async (request) => {
    const query = paginationQuerySchema.parse(request.query);
    const where = { verificationStatus: 'VERIFIED' };
    const [items, total] = await Promise.all([
      prisma.buyerProfile.findMany({
        where,
        include: {
          user: { select: { name: true, phone: true } },
        },
        orderBy: { businessName: 'asc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.buyerProfile.count({ where }),
    ]);
    return paginated(items, total, query.page, query.limit, { requestId: request.id });
  });

  app.get('/pending', { preHandler: [requireRole('ADMIN')] }, async (request) => {
    const pending = await prisma.buyerProfile.findMany({
      where: { verificationStatus: 'PENDING' },
      include: { user: { select: { name: true, phone: true } } },
      orderBy: { createdAt: 'asc' },
    });
    return ok(pending, { requestId: request.id });
  });

  app.put('/me', { preHandler: [requireAuth] }, async (request) => {
    const input = upsertBuyerSchema.parse(request.body);
    const buyer = await prisma.buyerProfile.upsert({
      where: { userId: request.authUser!.sub },
      create: {
        userId: request.authUser!.sub,
        businessName: input.businessName,
        district: input.district,
        state: input.state,
        ...(input.gstNumber !== undefined ? { gstNumber: input.gstNumber } : {}),
        ...(input.licenseNumber !== undefined ? { licenseNumber: input.licenseNumber } : {}),
      },
      update: {
        businessName: input.businessName,
        district: input.district,
        state: input.state,
        ...(input.gstNumber !== undefined ? { gstNumber: input.gstNumber } : {}),
        ...(input.licenseNumber !== undefined ? { licenseNumber: input.licenseNumber } : {}),
      },
    });
    return ok(buyer, { requestId: request.id });
  });

  app.patch('/:id/verify', { preHandler: [requireRole('ADMIN')] }, async (request) => {
    const { id } = request.params as { id: string };
    const input = verifyBuyerSchema.parse(request.body ?? {});

    const existing = await prisma.buyerProfile.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError('Buyer profile');
    }

    const updated = await prisma.$transaction(async (tx) => {
      const buyer = await tx.buyerProfile.update({
        where: { id },
        data: {
          verificationStatus: input.decision,
          verifiedAt: input.decision === 'VERIFIED' ? new Date() : null,
        },
      });

      await tx.buyerVerificationRecord.create({
        data: {
          buyerId: id,
          reviewerId: request.authUser!.sub,
          decision: input.decision,
          ...(input.documentRef !== undefined ? { documentRef: input.documentRef } : {}),
          ...(input.notes !== undefined ? { notes: input.notes } : {}),
        },
      });

      await tx.notification.create({
        data: {
          userId: buyer.userId,
          title: `Buyer Verification ${input.decision}`,
          body: `Your buyer profile for ${buyer.businessName} is now ${input.decision}.`,
        },
      });

      return buyer;
    });

    await recordAuditLog({
      actorId: request.authUser!.sub,
      entityType: 'BuyerProfile',
      entityId: id,
      action: `BUYER_${input.decision}`,
    });

    return ok(updated, { requestId: request.id });
  });

  app.get('/requirements', async (request) => {
    const requirements = await prisma.buyerRequirement.findMany({
      where: { isActive: true },
      include: {
        buyer: { select: { id: true, businessName: true, verificationStatus: true } },
        commodity: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return ok(requirements, { requestId: request.id });
  });

  app.post(
    '/requirements',
    { preHandler: [requireRole('BUYER', 'ADMIN')] },
    async (request, reply) => {
      const input = buyerRequirementSchema.parse(request.body);
      const buyer = await prisma.buyerProfile.findUnique({
        where: { userId: request.authUser!.sub },
      });
      if (!buyer) throw new NotFoundError('Buyer profile');

      const created = await prisma.buyerRequirement.create({
        data: {
          buyerId: buyer.id,
          commodityId: input.commodityId,
          requiredGrade: input.requiredGrade,
          minQuantity: input.minQuantity,
          unit: input.unit,
          deliveryDistrict: input.deliveryDistrict,
          deliveryState: input.deliveryState,
          ...(input.maxQuantity !== undefined ? { maxQuantity: input.maxQuantity } : {}),
          ...(input.deliveryPreferences !== undefined
            ? { deliveryPreferences: input.deliveryPreferences }
            : {}),
        },
      });

      return reply.status(201).send(ok(created, { requestId: request.id }));
    },
  );
}
