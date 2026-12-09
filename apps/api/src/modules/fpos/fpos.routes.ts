import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { createFpoSchema, paginationQuerySchema } from '@mandisetu/shared';
import { recordAuditLog } from '../../lib/audit.js';
import { requireAuth, requireRole } from '../../lib/auth-guard.js';
import { AppError, ConflictError, ForbiddenError, NotFoundError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { ok, paginated } from '../../lib/response.js';

const createPoolSchema = z.object({
  fpoId: z.string().min(1),
  commodityId: z.string().min(1),
  grade: z.enum(['A', 'B', 'C', 'FAQ']).default('A'),
  unit: z.enum(['QUINTAL', 'KG', 'TON']).default('QUINTAL'),
  targetQuantity: z.number().positive(),
});

const inviteMemberSchema = z.object({
  phone: z.string().trim().min(10).max(15),
  role: z.enum(['MEMBER', 'BOARD_MEMBER']).default('MEMBER'),
});

const approveMemberSchema = z.object({
  status: z.enum(['ACTIVE', 'SUSPENDED']).default('ACTIVE'),
});

const contributeSchema = z.object({
  quantity: z.number().positive(),
  grade: z.enum(['A', 'B', 'C', 'FAQ']).default('A'),
  unit: z.enum(['QUINTAL', 'KG', 'TON']).default('QUINTAL'),
});

export async function fposRoutes(app: FastifyInstance): Promise<void> {
  app.get('/', async (request) => {
    const query = paginationQuerySchema.parse(request.query);
    const [items, total] = await Promise.all([
      prisma.fpo.findMany({
        include: {
          _count: { select: { memberships: true, collectivePools: true } },
        },
        orderBy: { name: 'asc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.fpo.count(),
    ]);
    return paginated(items, total, query.page, query.limit, { requestId: request.id });
  });

  app.post('/', { preHandler: [requireRole('FPO_ADMIN', 'ADMIN')] }, async (request, reply) => {
    const input = createFpoSchema.parse(request.body);
    const created = await prisma.fpo.create({
      data: {
        ...input,
        adminUserId: request.authUser!.sub,
      },
    });

    await recordAuditLog({
      actorId: request.authUser!.sub,
      entityType: 'Fpo',
      entityId: created.id,
      action: 'FPO_CREATED',
    });

    return reply.status(201).send(ok(created, { requestId: request.id }));
  });

  app.post(
    '/:id/invite',
    { preHandler: [requireRole('FPO_ADMIN', 'ADMIN')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const input = inviteMemberSchema.parse(request.body);

      const fpo = await prisma.fpo.findUnique({ where: { id } });
      if (!fpo) throw new NotFoundError('FPO');
      if (fpo.adminUserId !== request.authUser!.sub && request.authUser!.role !== 'ADMIN') {
        throw new ForbiddenError('Only this FPO admin can invite members');
      }

      const targetUser = await prisma.user.findUnique({
        where: { phone: input.phone },
        include: { farmerProfile: true },
      });
      if (!targetUser || !targetUser.farmerProfile) {
        throw new NotFoundError('Farmer profile for phone number');
      }

      const membership = await prisma.fpoMembership.upsert({
        where: {
          fpoId_farmerId: { fpoId: id, farmerId: targetUser.farmerProfile.id },
        },
        create: {
          fpoId: id,
          farmerId: targetUser.farmerProfile.id,
          role: input.role,
          status: 'PENDING',
        },
        update: { role: input.role },
      });

      await prisma.notification.create({
        data: {
          userId: targetUser.id,
          title: `FPO Invitation: ${fpo.name}`,
          body: `You have been invited to join ${fpo.name} (${fpo.district}).`,
        },
      });

      return reply.status(201).send(ok(membership, { requestId: request.id }));
    },
  );

  app.post('/:id/join', { preHandler: [requireAuth] }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const farmer = await prisma.farmerProfile.findUnique({
      where: { userId: request.authUser!.sub },
    });
    if (!farmer) {
      throw new NotFoundError('Farmer profile');
    }

    const fpo = await prisma.fpo.findUnique({ where: { id } });
    if (!fpo) {
      throw new NotFoundError('FPO');
    }

    const existing = await prisma.fpoMembership.findUnique({
      where: { fpoId_farmerId: { fpoId: id, farmerId: farmer.id } },
    });
    if (existing && existing.status === 'ACTIVE') {
      throw new ConflictError('Farmer is already an active member of this FPO');
    }

    const membership = await prisma.fpoMembership.upsert({
      where: { fpoId_farmerId: { fpoId: id, farmerId: farmer.id } },
      create: {
        fpoId: id,
        farmerId: farmer.id,
        role: 'MEMBER',
        status: 'PENDING',
      },
      update: { status: 'PENDING' },
    });

    return reply.status(201).send(ok(membership, { requestId: request.id }));
  });

  app.patch(
    '/:id/members/:membershipId/approve',
    { preHandler: [requireRole('FPO_ADMIN', 'ADMIN')] },
    async (request) => {
      const { id, membershipId } = request.params as { id: string; membershipId: string };
      const input = approveMemberSchema.parse(request.body ?? {});

      const fpo = await prisma.fpo.findUnique({ where: { id } });
      if (!fpo) throw new NotFoundError('FPO');
      if (fpo.adminUserId !== request.authUser!.sub && request.authUser!.role !== 'ADMIN') {
        throw new ForbiddenError('Only this FPO admin can approve memberships');
      }

      const updated = await prisma.fpoMembership.update({
        where: { id: membershipId },
        data: { status: input.status },
      });

      return ok(updated, { requestId: request.id });
    },
  );

  app.get('/:id/members', { preHandler: [requireAuth] }, async (request) => {
    const { id } = request.params as { id: string };
    const members = await prisma.fpoMembership.findMany({
      where: { fpoId: id },
      include: {
        farmer: {
          include: { user: { select: { id: true, name: true, phone: true } } },
        },
      },
      orderBy: { joinedAt: 'desc' },
    });
    return ok(members, { requestId: request.id });
  });

  app.get('/pools', async (request) => {
    const pools = await prisma.collectivePool.findMany({
      include: {
        fpo: { select: { id: true, name: true, district: true, state: true } },
        commodity: { select: { id: true, name: true } },
        contributions: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    return ok(pools, { requestId: request.id });
  });

  app.post(
    '/pools',
    { preHandler: [requireRole('FPO_ADMIN', 'ADMIN')] },
    async (request, reply) => {
      const input = createPoolSchema.parse(request.body);
      const pool = await prisma.collectivePool.create({
        data: input,
      });
      return reply.status(201).send(ok(pool, { requestId: request.id }));
    },
  );

  app.post('/pools/:poolId/contribute', { preHandler: [requireAuth] }, async (request, reply) => {
    const { poolId } = request.params as { poolId: string };
    const input = contributeSchema.parse(request.body);

    const farmer = await prisma.farmerProfile.findUnique({
      where: { userId: request.authUser!.sub },
    });
    if (!farmer) throw new NotFoundError('Farmer profile');

    const pool = await prisma.collectivePool.findUnique({ where: { id: poolId } });
    if (!pool) throw new NotFoundError('Collective pool');
    if (pool.status === 'SOLD') {
      throw new ConflictError('Collective pool has already been sold');
    }
    if (input.grade !== pool.grade || input.unit !== pool.unit) {
      throw new AppError(
        `Contribution grade (${input.grade}) and unit (${input.unit}) must match pool (${pool.grade} / ${pool.unit})`,
        400,
        'GRADE_UNIT_MISMATCH',
      );
    }

    const membership = await prisma.fpoMembership.findUnique({
      where: { fpoId_farmerId: { fpoId: pool.fpoId, farmerId: farmer.id } },
    });
    if (!membership || membership.status !== 'ACTIVE') {
      throw new ForbiddenError('Farmer must be an approved ACTIVE member of the FPO to contribute');
    }

    const result = await prisma.$transaction(async (tx) => {
      const contribution = await tx.produceContribution.create({
        data: {
          poolId: pool.id,
          farmerId: farmer.id,
          commodityId: pool.commodityId,
          grade: input.grade,
          quantity: input.quantity,
          unit: input.unit,
          collectionStatus: 'COLLECTED',
        },
      });

      const newQty = Math.round((pool.currentQuantity + input.quantity) * 100) / 100;
      const updatedPool = await tx.collectivePool.update({
        where: { id: pool.id },
        data: {
          currentQuantity: newQty,
          status: newQty >= pool.targetQuantity ? 'READY_FOR_BUYER' : pool.status,
        },
      });

      return { contribution, pool: updatedPool };
    });

    await recordAuditLog({
      actorId: request.authUser!.sub,
      entityType: 'ProduceContribution',
      entityId: result.contribution.id,
      action: 'POOL_CONTRIBUTION_RECORDED',
      metadata: { poolId, quantity: input.quantity },
    });

    return reply.status(201).send(ok(result, { requestId: request.id }));
  });
}
