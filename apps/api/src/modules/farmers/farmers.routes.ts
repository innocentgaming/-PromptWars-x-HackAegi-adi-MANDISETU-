import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { requireAuth } from '../../lib/auth-guard.js';
import { NotFoundError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { ok } from '../../lib/response.js';

const upsertFarmerSchema = z.object({
  village: z.string().max(100).optional(),
  district: z.string().min(2).max(100),
  state: z.string().min(2).max(100),
  pincode: z
    .string()
    .regex(/^[0-9]{6}$/)
    .optional(),
  farmSizeAcres: z.number().positive().optional(),
  primaryCrops: z.string().max(300).default(''),
  fpoId: z.string().optional(),
});

export async function farmersRoutes(app: FastifyInstance): Promise<void> {
  app.get('/me', { preHandler: [requireAuth] }, async (request) => {
    const profile = await prisma.farmerProfile.findUnique({
      where: { userId: request.authUser!.sub },
      include: { fpo: true },
    });
    if (!profile) {
      throw new NotFoundError('Farmer profile');
    }
    return ok(profile, { requestId: request.id });
  });

  app.put('/me', { preHandler: [requireAuth] }, async (request) => {
    const input = upsertFarmerSchema.parse(request.body);
    const profile = await prisma.farmerProfile.upsert({
      where: { userId: request.authUser!.sub },
      create: {
        userId: request.authUser!.sub,
        district: input.district,
        state: input.state,
        primaryCrops: input.primaryCrops,
        ...(input.village !== undefined ? { village: input.village } : {}),
        ...(input.pincode !== undefined ? { pincode: input.pincode } : {}),
        ...(input.farmSizeAcres !== undefined ? { farmSizeAcres: input.farmSizeAcres } : {}),
        ...(input.fpoId !== undefined ? { fpoId: input.fpoId } : {}),
      },
      update: {
        district: input.district,
        state: input.state,
        primaryCrops: input.primaryCrops,
        ...(input.village !== undefined ? { village: input.village } : {}),
        ...(input.pincode !== undefined ? { pincode: input.pincode } : {}),
        ...(input.farmSizeAcres !== undefined ? { farmSizeAcres: input.farmSizeAcres } : {}),
        ...(input.fpoId !== undefined ? { fpoId: input.fpoId } : {}),
      },
    });
    return ok(profile, { requestId: request.id });
  });
}
