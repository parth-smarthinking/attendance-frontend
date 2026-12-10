import { create, type AxiosError, type InternalAxiosRequestConfig } from 'axios';

import { env } from '@/config/env';
import { useAuthStore } from '@/stores/auth-store';
import type { AuthTokens, DataResponse } from '@/types/api';

import { toApiError } from './errors';

/**
 * Shared HTTP client (BRD 7.1): Bearer token, X-Device-Id, X-App-Version,
 * one refresh-token rotation on 401, errors normalised to ApiError.
 */
export const api = create({ baseURL: env.apiUrl, timeout: 20_000 });

/** Bare client (no interceptors) used only for the refresh call. */
const refreshClient = create({ baseURL: env.apiUrl, timeout: 20_000 });

api.interceptors.request.use((config) => {
  const { accessToken, deviceUid } = useAuthStore.getState();
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  if (deviceUid) config.headers['X-Device-Id'] = deviceUid;
  config.headers['X-App-Version'] = env.appVersion;
  return config;
});

let refreshing: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const { refreshToken, deviceUid, setTokens, signOut } = useAuthStore.getState();
  if (!refreshToken) return null;
  try {
    // A mobile refresh token is bound to this phone: the server checks X-Device-Id here too.
    const res = await refreshClient.post<DataResponse<AuthTokens>>(
      '/auth/refresh',
      { refresh_token: refreshToken },
      { headers: deviceUid ? { 'X-Device-Id': deviceUid, 'X-App-Version': env.appVersion } : undefined },
    );
    await setTokens(res.data.data.access_token, res.data.data.refresh_token);
    return res.data.data.access_token;
  } catch {
    await signOut();
    return null;
  }
}

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as
      (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined;
    const isAuthCall = /^\/auth\/(otp|refresh|logout)/.test(original?.url ?? '');
    if (error.response?.status === 401 && original && !original._retried && !isAuthCall) {
      original._retried = true;
      refreshing ??= refreshAccessToken().finally(() => (refreshing = null));
      const token = await refreshing;
      if (token) return api(original);
    }
    throw toApiError(error);
  },
);
