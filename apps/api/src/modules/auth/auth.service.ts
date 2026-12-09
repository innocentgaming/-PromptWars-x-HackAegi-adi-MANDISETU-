import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { LoginInput, RegisterInput, UserRole } from '@mandisetu/shared';
import { env } from '../../config/env.js';
import { recordAuditLog } from '../../lib/audit.js';
import { signAuthToken } from '../../lib/auth-guard.js';
import { ConflictError, UnauthorizedError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';

interface RefreshTokenPayload {
  sub: string;
  jti: string;
  type: 'refresh';
}

async function createSessionAndTokens(
  user: { id: string; role: string; name: string; preferredLocale: string },
  meta?: { userAgent?: string | undefined; ipAddress?: string | undefined },
) {
  const tokenId = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  await prisma.userSession.create({
    data: {
      userId: user.id,
      tokenId,
      expiresAt,
      ...(meta?.userAgent ? { userAgent: meta.userAgent } : {}),
      ...(meta?.ipAddress ? { ipAddress: meta.ipAddress } : {}),
    },
  });

  const token = signAuthToken({
    sub: user.id,
    jti: tokenId,
    role: user.role as UserRole,
    name: user.name,
    locale: user.preferredLocale,
  });

  const refreshToken = jwt.sign(
    { sub: user.id, jti: tokenId, type: 'refresh' } satisfies RefreshTokenPayload,
    env.JWT_SECRET,
    { expiresIn: '30d' },
  );

  return { token, refreshToken, tokenId, expiresAt };
}

export async function registerUser(
  input: RegisterInput,
  meta?: { userAgent?: string | undefined; ipAddress?: string | undefined },
) {
  const existing = await prisma.user.findUnique({ where: { phone: input.phone } });
  if (existing) {
    throw new ConflictError('An account with this phone number already exists');
  }

  const passwordHash = await bcrypt.hash(input.password, env.BCRYPT_ROUNDS);
  const user = await prisma.user.create({
    data: {
      name: input.name,
      phone: input.phone,
      passwordHash,
      role: input.role,
      preferredLocale: input.preferredLocale,
    },
    select: {
      id: true,
      name: true,
      phone: true,
      role: true,
      preferredLocale: true,
      createdAt: true,
    },
  });

  const session = await createSessionAndTokens(user, meta);
  await recordAuditLog({
    actorId: user.id,
    entityType: 'User',
    entityId: user.id,
    action: 'USER_REGISTERED',
    metadata: { role: user.role },
  });

  return { user, token: session.token, refreshToken: session.refreshToken };
}

export async function loginUser(
  input: LoginInput,
  meta?: { userAgent?: string | undefined; ipAddress?: string | undefined },
) {
  const user = await prisma.user.findUnique({ where: { phone: input.phone } });
  if (!user || !user.isActive) {
    throw new UnauthorizedError('Invalid phone number or password');
  }

  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) {
    throw new UnauthorizedError('Invalid phone number or password');
  }

  const session = await createSessionAndTokens(user, meta);

  return {
    user: {
      id: user.id,
      name: user.name,
      phone: user.phone,
      role: user.role,
      preferredLocale: user.preferredLocale,
    },
    token: session.token,
    refreshToken: session.refreshToken,
  };
}

export async function rotateRefreshToken(
  rawRefreshToken: string,
  meta?: { userAgent?: string | undefined; ipAddress?: string | undefined },
) {
  let decoded: RefreshTokenPayload;
  try {
    decoded = jwt.verify(rawRefreshToken, env.JWT_SECRET) as RefreshTokenPayload;
  } catch {
    throw new UnauthorizedError('Invalid or expired refresh token');
  }

  if (decoded.type !== 'refresh' || !decoded.jti) {
    throw new UnauthorizedError('Invalid refresh token payload');
  }

  const existingSession = await prisma.userSession.findUnique({
    where: { tokenId: decoded.jti },
    include: { user: true },
  });

  if (
    !existingSession ||
    existingSession.revokedAt !== null ||
    existingSession.expiresAt < new Date() ||
    !existingSession.user.isActive
  ) {
    throw new UnauthorizedError('Refresh token has been revoked or expired');
  }

  // Revoke old session token atomically before issuing rotated tokens
  await prisma.userSession.update({
    where: { id: existingSession.id },
    data: { revokedAt: new Date() },
  });

  const next = await createSessionAndTokens(existingSession.user, meta);
  return {
    token: next.token,
    refreshToken: next.refreshToken,
  };
}

export async function revokeSession(tokenId: string, userId: string): Promise<void> {
  await prisma.userSession.updateMany({
    where: { tokenId, userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}
