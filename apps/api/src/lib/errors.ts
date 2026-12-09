import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import type { ApiErrorResponse } from '@mandisetu/shared';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(message: string, statusCode = 400, code = 'BAD_REQUEST', details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required') {
    super(message, 401, 'UNAUTHORIZED');
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'You do not have permission to perform this action') {
    super(message, 403, 'FORBIDDEN');
  }
}

export class NotFoundError extends AppError {
  constructor(resource = 'Resource') {
    super(`${resource} not found`, 404, 'NOT_FOUND');
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 409, 'CONFLICT');
  }
}

export function errorHandler(
  error: FastifyError | Error,
  request: FastifyRequest,
  reply: FastifyReply,
): FastifyReply {
  if (error instanceof ZodError) {
    const payload: ApiErrorResponse = {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid request payload or parameters',
        details: error.flatten().fieldErrors,
        requestId: request.id,
      },
    };
    return reply.status(400).send(payload);
  }

  if (error instanceof AppError) {
    const payload: ApiErrorResponse = {
      success: false,
      error: {
        code: error.code,
        message: error.message,
        details: error.details,
        requestId: request.id,
      },
    };
    return reply.status(error.statusCode).send(payload);
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      const payload: ApiErrorResponse = {
        success: false,
        error: {
          code: 'CONFLICT',
          message: 'A record with this unique identifier already exists',
          details: error.meta,
          requestId: request.id,
        },
      };
      return reply.status(409).send(payload);
    }
    if (error.code === 'P2025') {
      const payload: ApiErrorResponse = {
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Referenced record was not found',
          requestId: request.id,
        },
      };
      return reply.status(404).send(payload);
    }
    if (error.code === 'P2003') {
      const payload: ApiErrorResponse = {
        success: false,
        error: {
          code: 'INVALID_REFERENCE',
          message: 'Referenced foreign key record does not exist',
          requestId: request.id,
        },
      };
      return reply.status(400).send(payload);
    }
  }

  if ('statusCode' in error && error.statusCode === 429) {
    const payload: ApiErrorResponse = {
      success: false,
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many requests, please try again later',
        requestId: request.id,
      },
    };
    return reply.status(429).send(payload);
  }

  request.log.error({ err: error }, 'Unhandled server error');

  const payload: ApiErrorResponse = {
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred',
      requestId: request.id,
    },
  };
  return reply.status(500).send(payload);
}
