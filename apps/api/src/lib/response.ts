import type { ApiSuccessResponse, DataProvenance } from '@mandisetu/shared';

export function ok<T>(
  data: T,
  options?: {
    provenance?: DataProvenance;
    disclaimer?: string;
    requestId?: string;
  },
): ApiSuccessResponse<T> {
  return {
    success: true,
    data,
    meta: {
      ...(options?.provenance ? { provenance: options.provenance } : {}),
      ...(options?.disclaimer ? { disclaimer: options.disclaimer } : {}),
      ...(options?.requestId ? { requestId: options.requestId } : {}),
      timestamp: new Date().toISOString(),
    },
  };
}

export interface PaginatedData<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export function paginated<T>(
  items: T[],
  total: number,
  page: number,
  limit: number,
  options?: {
    provenance?: DataProvenance;
    disclaimer?: string;
    requestId?: string;
  },
): ApiSuccessResponse<PaginatedData<T>> {
  return ok(
    {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    },
    options,
  );
}
