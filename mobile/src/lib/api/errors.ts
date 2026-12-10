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

/** A sentence to show the employee. Server messages are already written for them. */
export function errorMessage(err: unknown): string {
  const e = toApiError(err);
  if (e.code === 'NETWORK_ERROR') return 'No internet connection. Check your network and try again.';
  if (e.code === 'RATE_LIMITED') return 'Too many tries. Wait a minute and try again.';
  if (e.code === 'INTERNAL_ERROR' || e.code === 'SERVICE_UNAVAILABLE') return 'Something went wrong on the server. Try again in a moment.';
  return e.message;
}
