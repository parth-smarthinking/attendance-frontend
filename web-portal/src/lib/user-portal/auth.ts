"use client";

import { createApiClient, toTokenPair, type OtpSendResponse, type OtpVerifyRequest, type OtpVerifyResponse } from "@/lib/api";
import * as mock from "./mock-api";
import { DEMO_MODE, getDeviceUid, sessionStore } from "./store";

/**
 * Employee sign-in (attendance-backend POST /auth/otp/send + /auth/otp/verify).
 *
 * While NEXT_PUBLIC_USE_MOCK_API is not "false" the employee pages run on demo data, so sign-in
 * uses the mock as well. With the mock off these calls go to the real backend.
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
  if (DEMO_MODE) return mock.sendOtp(phone);
  return employeeApi.post<OtpSendResponse>("/auth/otp/send", { phone }, { auth: false });
}

export function verifyOtp(req: OtpVerifyRequest): Promise<OtpVerifyResponse> {
  if (DEMO_MODE) return mock.verifyOtp(req);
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
    if (DEMO_MODE) await mock.logout();
    else if (s?.tokens) await employeeApi.post("/auth/logout", { refresh_token: s.tokens.refreshToken });
  } catch {
    /* already invalid on the server */
  } finally {
    sessionStore.set(null);
  }
}
