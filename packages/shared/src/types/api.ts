export interface ApiSuccess<T> {
  data: T;
  meta?: ApiMeta;
}

export interface ApiError {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface ApiMeta {
  total?: number;
  page?: number;
  limit?: number;
  hasNext?: boolean;
  cursor?: string;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

export function isApiError(res: ApiResponse<unknown>): res is ApiError {
  return 'error' in res;
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
  cursor?: string;
}
