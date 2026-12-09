/**
 * Fetch wrapper for the attendance backend.
 *
 * - Calls go to /api/v1 on this server; next.config.ts forwards them to the backend (API_URL).
 * - Success bodies are `{ data }`; the wrapper returns `data`.
 * - Errors are `{ error: { code, message, details } }`; the wrapper throws ApiError.
 * - Signed-in calls send `Authorization: Bearer`. A 401 refreshes the token pair once
 *   (POST /auth/refresh, rotating) and retries; if that fails the session ends.
 */

import type { ApiErrorBody, ErrorCode, ListResponse } from "./common";
import type { AuthTokens } from "./auth";
import { API_BASE } from "./endpoints";

export class ApiError extends Error {
  constructor(
    public code: ErrorCode | "NETWORK_ERROR",
    message: string,
    public details: NonNullable<ApiErrorBody["error"]["details"]> & { [key: string]: unknown } = {},
    /** HTTP status, 0 when the server was not reached. */
    public status = 0,
  ) {
    super(message);
  }
}

export const isApiError = (e: unknown): e is ApiError => e instanceof ApiError;

/** A message that is safe to show for any error. */
export function errorMessage(e: unknown, fallback = "Something went wrong. Try again.") {
  return e instanceof ApiError ? e.message : fallback;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  /** Epoch ms when the access token expires. */
  expiresAt: number;
}

export const toTokenPair = (t: AuthTokens): TokenPair => ({
  accessToken: t.access_token,
  refreshToken: t.refresh_token,
  // Refresh 30 s early so a request never leaves with a token about to expire.
  expiresAt: Date.now() + (t.expires_in - 30) * 1000,
});

export interface ClientOptions {
  /** Current tokens, or null when signed out. */
  getTokens: () => TokenPair | null;
  saveTokens: (t: TokenPair) => void;
  /** Called when the session can no longer be used (refresh failed or revoked). */
  onSessionEnded: () => void;
  /** Extra headers on every call, e.g. X-Device-Id for employee sessions. */
  headers?: () => Record<string, string>;
}

export interface RequestOptions {
  body?: unknown;
  /** Query string values; undefined / null / "" are left out. */
  query?: Record<string, string | number | boolean | null | undefined>;
  /** Send the access token (default true). */
  auth?: boolean;
  /** Return the whole body instead of `data` (lists: `{ data, meta }`). */
  raw?: boolean;
  signal?: AbortSignal;
}

async function send(method: string, path: string, opts: RequestOptions, headers: Record<string, string>) {
  const url = new URL(API_BASE + path, window.location.origin);
  for (const [k, v] of Object.entries(opts.query ?? {})) {
    if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
  }
  const isForm = typeof FormData !== "undefined" && opts.body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers: { Accept: "application/json", ...(opts.body !== undefined && !isForm ? { "Content-Type": "application/json" } : {}), ...headers },
      body: opts.body === undefined ? undefined : isForm ? (opts.body as FormData) : JSON.stringify(opts.body),
      signal: opts.signal,
    });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw new ApiError("NETWORK_ERROR", "Couldn't reach the server. Check your connection and try again.");
  }
  if (res.status === 204) return undefined;
  const contentType = res.headers.get("content-type") ?? "";
  if (res.ok && !contentType.includes("json")) return res.blob();
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const err = (json as ApiErrorBody | null)?.error;
    if (err) throw new ApiError(err.code, err.message, err.details ?? {}, res.status);
    throw new ApiError(
      res.status >= 500 ? "INTERNAL_ERROR" : "NETWORK_ERROR",
      res.status === 500 || res.status === 502 || res.status === 503 ? "The server isn't responding. Try again in a minute." : `Request failed (${res.status}).`,
      {},
      res.status,
    );
  }
  return opts.raw ? json : (json as { data: unknown } | null)?.data;
}

export function createApiClient(o: ClientOptions) {
  let refreshing: Promise<TokenPair | null> | null = null;

  /** One refresh at a time: concurrent 401s wait for the same call (the server rotates tokens). */
  function refresh(): Promise<TokenPair | null> {
    const current = o.getTokens();
    if (!current) return Promise.resolve(null);
    refreshing ??= send("POST", "/auth/refresh", { body: { refresh_token: current.refreshToken } }, o.headers?.() ?? {})
      .then((data) => {
        const next = toTokenPair(data as AuthTokens);
        o.saveTokens(next);
        return next;
      })
      .catch((e) => {
        if (e instanceof ApiError && e.code !== "NETWORK_ERROR" && e.status < 500) o.onSessionEnded();
        return null;
      })
      .finally(() => {
        refreshing = null;
      });
    return refreshing;
  }

  async function request<T>(method: string, path: string, opts: RequestOptions = {}): Promise<T> {
    const auth = opts.auth ?? true;
    const headers = () => {
      const h = { ...(o.headers?.() ?? {}) };
      const t = auth ? o.getTokens() : null;
      if (t) h.Authorization = `Bearer ${t.accessToken}`;
      return h;
    };
    if (auth) {
      const t = o.getTokens();
      if (!t) {
        o.onSessionEnded();
        throw new ApiError("UNAUTHORIZED", "Please sign in again.", {}, 401);
      }
      if (t.expiresAt <= Date.now()) await refresh();
    }
    try {
      return (await send(method, path, opts, headers())) as T;
    } catch (e) {
      if (!auth || !(e instanceof ApiError) || e.status !== 401) throw e;
      const next = await refresh();
      if (!next) {
        o.onSessionEnded();
        throw new ApiError("UNAUTHORIZED", "Your session has ended. Please sign in again.", {}, 401);
      }
      return (await send(method, path, opts, headers())) as T;
    }
  }

  /** One page of a list: `{ data, meta: { page, limit, total } }`. */
  function page<T>(path: string, query?: RequestOptions["query"], opts?: RequestOptions) {
    return request<ListResponse<T>>("GET", path, { ...opts, query, raw: true });
  }

  /** Every row of a list (the server caps limit at 100), for dropdowns and small tables. */
  async function all<T>(path: string, query?: RequestOptions["query"], opts?: RequestOptions): Promise<T[]> {
    const out: T[] = [];
    for (let n = 1; n <= 50; n++) {
      const res = await page<T>(path, { ...query, page: n, limit: 100 }, opts);
      out.push(...res.data);
      if (out.length >= res.meta.total || res.data.length === 0) break;
    }
    return out;
  }

  return {
    request,
    page,
    all,
    get: <T>(path: string, opts?: RequestOptions) => request<T>("GET", path, opts),
    post: <T>(path: string, body?: unknown, opts?: RequestOptions) => request<T>("POST", path, { ...opts, body }),
    put: <T>(path: string, body?: unknown, opts?: RequestOptions) => request<T>("PUT", path, { ...opts, body }),
    patch: <T>(path: string, body?: unknown, opts?: RequestOptions) => request<T>("PATCH", path, { ...opts, body }),
    delete: <T>(path: string, opts?: RequestOptions) => request<T>("DELETE", path, opts),
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;

/** Sign-in errors in words: adds the wait time to lockouts and the tries left to a wrong OTP. */
export function authErrorMessage(e: unknown, fallback = "Couldn't sign you in. Check your connection and try again.") {
  if (!(e instanceof ApiError)) return fallback;
  const wait = Number(e.details.retry_after);
  const waitText = wait > 0 ? (wait >= 90 ? `${Math.ceil(wait / 60)} min` : `${Math.ceil(wait)} s`) : null;
  switch (e.code) {
    case "OTP_INVALID": {
      const left = Number(e.details.attempts_left);
      return Number.isFinite(left) && e.details.attempts_left !== undefined
        ? left > 0
          ? `Wrong code. ${left} ${left === 1 ? "try" : "tries"} left.`
          : "Wrong code. Request a new one."
        : "Wrong code.";
    }
    case "OTP_LOCKED":
      return `Too many wrong codes. Try again${waitText ? ` in ${waitText}` : " later"}.`;
    case "RATE_LIMITED":
      return waitText ? `${e.message.replace(/ Try again later\.?$/, "")} Try again in ${waitText}.` : e.message;
    case "VALIDATION_ERROR":
      return e.details.fields?.[0] ? `${e.message}: ${e.details.fields[0]}` : e.message;
    default:
      return e.message;
  }
}
