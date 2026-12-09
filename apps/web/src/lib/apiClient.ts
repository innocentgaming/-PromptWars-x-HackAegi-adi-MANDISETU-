import type { ApiErrorResponse, ApiSuccessResponse } from '@mandisetu/shared';
import { webEnv } from '../config/env';

export class ApiClientError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

export async function apiFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<ApiSuccessResponse<T>> {
  const token = localStorage.getItem('mandisetu_token');
  const headers = new Headers(init?.headers);
  headers.set('Content-Type', 'application/json');
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${webEnv.apiBaseUrl}${path}`, {
    ...init,
    headers,
  });

  const payload = (await response.json()) as ApiSuccessResponse<T> | ApiErrorResponse;
  if (!response.ok || !payload.success) {
    const errPayload = payload as ApiErrorResponse;
    throw new ApiClientError(
      errPayload.error?.code ?? 'API_ERROR',
      errPayload.error?.message ?? 'Request failed',
      response.status,
    );
  }

  return payload;
}
