import { isAxiosError } from 'axios';

import type { ApiErrorBody, ErrorCode } from '@/types/api';

export class ApiError extends Error {
  constructor(
    public code: ErrorCode,
    message: string,
    public status?: number,
    public details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Normalises any thrown value into an ApiError using the BRD error shape. */
export function toApiError(err: unknown): ApiError {
  if (err instanceof ApiError) return err;
  if (isAxiosError<ApiErrorBody>(err)) {
    const body = err.response?.data?.error;
    if (body) return new ApiError(body.code, body.message, err.response?.status, body.details);
    if (!err.response) return new ApiError('NETWORK_ERROR', 'No internet connection');
  }
  return new ApiError('INTERNAL_ERROR', 'Something went wrong');
}
