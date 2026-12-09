import type { FastifyReply, FastifyRequest } from 'fastify';
import { prisma } from './prisma.js';

export async function withIdempotency<T>(
  request: FastifyRequest,
  reply: FastifyReply,
  scope: string,
  handler: () => Promise<{ statusCode: number; body: T }>,
): Promise<FastifyReply> {
  const rawKey = request.headers['idempotency-key'];
  const key = typeof rawKey === 'string' ? rawKey.trim() : '';

  if (!key) {
    const result = await handler();
    return reply.status(result.statusCode).send(result.body);
  }

  const scopedKey = `${scope}:${key}`;
  const existing = await prisma.idempotencyRecord.findUnique({
    where: { key: scopedKey },
  });

  if (existing && existing.expiresAt > new Date()) {
    return reply
      .header('x-idempotent-replay', 'true')
      .status(existing.statusCode)
      .send(JSON.parse(existing.responseBody));
  }

  const result = await handler();
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  await prisma.idempotencyRecord.upsert({
    where: { key: scopedKey },
    create: {
      key: scopedKey,
      scope,
      statusCode: result.statusCode,
      responseBody: JSON.stringify(result.body),
      expiresAt,
    },
    update: {
      statusCode: result.statusCode,
      responseBody: JSON.stringify(result.body),
      expiresAt,
    },
  });

  return reply.status(result.statusCode).send(result.body);
}
