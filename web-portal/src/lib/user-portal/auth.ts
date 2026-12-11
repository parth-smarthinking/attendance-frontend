"use client";

import { createApiClient, toTokenPair, type OtpSendResponse, type OtpVerifyRequest, type OtpVerifyResponse } from "@/lib/api";
import { getDeviceUid, sessionStore } from "./store";

/**
 * Employee sign-in (attendance-backend POST /auth/otp/send + /auth/otp/verify).
 *
 * The browser registers as a WEB device (attendance-backend branch feature/web-login,
 * migration 20261209000000_web_platform). Same approval rules as a phone.
 */

/** Sent as device.app_version and X-App-Version; the backend checks it against min_app_version. */
export const WEB_APP_VERSION = "1.0.0";

/** API client for employee pages. Phone sessions are bound to the device: X-Device-Id on every call. */
export const employeeApi = createApiClient({
  getTokens: () => sessionStore.get()?.tokens ?? null,
  saveTokens: (tokens) => sessionStore.set((s) => (s ? { ...s, tokens } : s)),
  onSessionEnded: () => sessionStore.set(null),
  headers: () => ({ "X-Device-Id": getDeviceUid(), "X-App-Version": WEB_APP_VERSION }),
});

export function sendOtp(phone: string): Promise<OtpSendResponse> {
  return employeeApi.post<OtpSendResponse>("/auth/otp/send", { phone }, { auth: false });
}

export function verifyOtp(req: OtpVerifyRequest): Promise<OtpVerifyResponse> {
  return employeeApi.post<OtpVerifyResponse>("/auth/otp/verify", req, { auth: false });
}

/** Save the signed-in employee. */
export function startEmployeeSession(res: OtpVerifyResponse, phone: string) {
  sessionStore.set({
    userId: res.user.id,
    fullName: res.user.full_name,
    employeeCode: res.user.employee_code,
    role: res.user.role,
    phone,
    tokens: toTokenPair(res),
    deviceStatus: res.device_status ?? "PENDING",
    locationIntroSeen: false,
  });
}

/** AUTH-07: revoke the session on the server, then forget it here even if that fails. */
export async function logoutEmployee() {
  const s = sessionStore.get();
  try {
    if (s?.tokens) await employeeApi.post("/auth/logout", { refresh_token: s.tokens.refreshToken });
  } catch {
    /* already invalid on the server */
  } finally {
    sessionStore.set(null);
  }
}

/** The /me page to return to after sign-in, from ?next=. Only employee pages, so it can't send people elsewhere. */
export function employeeNext(): string {
  if (typeof window === "undefined") return "/me";
  const next = new URLSearchParams(window.location.search).get("next");
  return next && /^\/me(\/|\?|$)/.test(next) && !next.startsWith("/me/location") && !next.startsWith("/me/device-pending") ? next : "/me";
}
