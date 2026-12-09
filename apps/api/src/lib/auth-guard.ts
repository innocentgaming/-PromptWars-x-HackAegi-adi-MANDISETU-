import type { FastifyRequest } from 'fastify';
import jwt from 'jsonwebtoken';
import type { UserRole } from '@mandisetu/shared';
import { env } from '../config/env.js';
import { ForbiddenError, UnauthorizedError } from './errors.js';
import { prisma } from './prisma.js';

export interface AuthUser {
  sub: string;
  jti: string;
  role: UserRole;
  name: string;
  locale: string;
}

declare module 'fastify' {
  interface FastifyRequest {
    authUser?: AuthUser;
  }
}

export function signAuthToken(payload: AuthUser): string {
  const options: jwt.SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as NonNullable<jwt.SignOptions['expiresIn']>,
  };
  return jwt.sign(payload, env.JWT_SECRET, options);
}

export function verifyAuthToken(token: string): AuthUser {
  try {
    return jwt.verify(token, env.JWT_SECRET) as AuthUser;
  } catch {
    throw new UnauthorizedError('Invalid or expired authentication token');
  }
}

export async function requireAuth(request: FastifyRequest): Promise<void> {
  const header = request.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw new UnauthorizedError('Missing Bearer authorization header');
  }
  const token = header.slice('Bearer '.length).trim();
  const decoded = verifyAuthToken(token);

  if (decoded.jti) {
    const session = await prisma.userSession.findUnique({
      where: { tokenId: decoded.jti },
    });
    if (!session || session.revokedAt !== null || session.expiresAt < new Date()) {
      throw new UnauthorizedError('Session has been revoked or expired');
    }
  }

  request.authUser = decoded;
}

export function requireRole(...allowedRoles: UserRole[]) {
  return async (request: FastifyRequest): Promise<void> => {
    await requireAuth(request);
    if (!request.authUser || !allowedRoles.includes(request.authUser.role)) {
      throw new ForbiddenError(`Requires one of roles: ${allowedRoles.join(', ')}`);
    }
  };
}
