import type { FastifyInstance } from 'fastify';
import { requireAuth } from '../../lib/auth-guard.js';
import { prisma } from '../../lib/prisma.js';
import { ok } from '../../lib/response.js';

export async function notificationsRoutes(app: FastifyInstance): Promise<void> {
  app.get('/', { preHandler: [requireAuth] }, async (request) => {
    const items = await prisma.notification.findMany({
      where: { userId: request.authUser!.sub },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
    return ok(items, { requestId: request.id });
  });

  app.patch('/:id/read', { preHandler: [requireAuth] }, async (request) => {
    const { id } = request.params as { id: string };
    const updated = await prisma.notification.updateMany({
      where: { id, userId: request.authUser!.sub },
      data: { isRead: true },
    });
    return ok({ updatedCount: updated.count }, { requestId: request.id });
  });

  app.patch('/read-all', { preHandler: [requireAuth] }, async (request) => {
    const updated = await prisma.notification.updateMany({
      where: { userId: request.authUser!.sub, isRead: false },
      data: { isRead: true },
    });
    return ok({ updatedCount: updated.count }, { requestId: request.id });
  });
}
