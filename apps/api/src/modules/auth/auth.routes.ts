import bcrypt from 'bcryptjs';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { SUPPORTED_LOCALES, loginSchema, registerSchema } from '@mandisetu/shared';
import { env } from '../../config/env.js';
import { requireAuth } from '../../lib/auth-guard.js';
import { UnauthorizedError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { ok } from '../../lib/response.js';
import { loginUser, registerUser, revokeSession, rotateRefreshToken } from './auth.service.js';

const refreshSchema = z.object({
  refreshToken: z.string().min(10),
});

const updateMeSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  preferredLocale: z.enum(SUPPORTED_LOCALES).optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128),
});

export async function authRoutes(app: FastifyInstance): Promise<void> {
  app.post('/register', async (request, reply) => {
    const input = registerSchema.parse(request.body);
    const result = await registerUser(input, {
      userAgent: request.headers['user-agent'],
      ipAddress: request.ip,
    });
    return reply.status(201).send(ok(result, { requestId: request.id }));
  });

  app.post('/login', async (request) => {
    const input = loginSchema.parse(request.body);
    const result = await loginUser(input, {
      userAgent: request.headers['user-agent'],
      ipAddress: request.ip,
    });
    return ok(result, { requestId: request.id });
  });

  app.post('/refresh', async (request) => {
    const input = refreshSchema.parse(request.body);
    const rotated = await rotateRefreshToken(input.refreshToken, {
      userAgent: request.headers['user-agent'],
      ipAddress: request.ip,
    });
    return ok(rotated, { requestId: request.id });
  });

  app.post('/logout', { preHandler: [requireAuth] }, async (request) => {
    await revokeSession(request.authUser!.jti, request.authUser!.sub);
    return ok({ loggedOut: true }, { requestId: request.id });
  });

  app.get('/me', { preHandler: [requireAuth] }, async (request) => {
    const user = await prisma.user.findUnique({
      where: { id: request.authUser!.sub },
      select: {
        id: true,
        name: true,
        phone: true,
        role: true,
        preferredLocale: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    return ok(user, { requestId: request.id });
  });

  app.patch('/me', { preHandler: [requireAuth] }, async (request) => {
    const input = updateMeSchema.parse(request.body);
    const updated = await prisma.user.update({
      where: { id: request.authUser!.sub },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.preferredLocale !== undefined ? { preferredLocale: input.preferredLocale } : {}),
      },
      select: {
        id: true,
        name: true,
        phone: true,
        role: true,
        preferredLocale: true,
        updatedAt: true,
      },
    });
    return ok(updated, { requestId: request.id });
  });

  app.post('/password', { preHandler: [requireAuth] }, async (request) => {
    const input = changePasswordSchema.parse(request.body);
    const user = await prisma.user.findUnique({ where: { id: request.authUser!.sub } });
    if (!user || !(await bcrypt.compare(input.currentPassword, user.passwordHash))) {
      throw new UnauthorizedError('Current password is incorrect');
    }

    const passwordHash = await bcrypt.hash(input.newPassword, env.BCRYPT_ROUNDS);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });
    return ok({ passwordUpdated: true }, { requestId: request.id });
  });

  app.get('/sessions', { preHandler: [requireAuth] }, async (request) => {
    const sessions = await prisma.userSession.findMany({
      where: { userId: request.authUser!.sub },
      select: {
        id: true,
        tokenId: true,
        userAgent: true,
        ipAddress: true,
        expiresAt: true,
        revokedAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    return ok(sessions, { requestId: request.id });
  });
}
