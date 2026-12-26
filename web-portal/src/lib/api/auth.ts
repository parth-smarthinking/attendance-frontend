/** Auth payloads (BRD 7.2, AUTH-01…08). Used by the W1 login screen and the session. */

import type { DeviceStatus, Id, IsoDateTime, Role } from "./common";

/* ---------- POST /auth/login  (web: email + password, AUTH-06) ---------- */
// Matches attendance-backend src/modules/auth. EMPLOYEE accounts cannot sign in on the web.
// 5 wrong passwords lock the email for 15 min (RATE_LIMITED, details.retry_after).

export interface LoginRequest {
  email: string;
  /** Encrypted (a JWE, see password-crypto.ts) when a public key is configured, otherwise plain. */
  password: string;
}

export interface AuthUser {
  id: Id;
  full_name: string;
  employee_code: string;
  role: Role;
}

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  /** Access token lifetime in seconds (900). */
  expires_in: number;
  token_type?: "Bearer";
}

export interface AuthSession extends AuthTokens {
  user: AuthUser;
  /** Only present for phone (OTP) logins. */
  device_status?: DeviceStatus;
}

/** Password was right and the user has MFA on: an OTP went to their mobile. */
export interface LoginMfaChallenge {
  mfa_required: true;
  /** Single use, valid 5 minutes. Send it to POST /auth/login/otp. */
  mfa_token: string;
  expires_in: number;
  resend_after: number;
}

export type LoginResponse = LoginMfaChallenge | (AuthSession & { mfa_required: false });

export const isMfaChallenge = (r: LoginResponse): r is LoginMfaChallenge => r.mfa_required === true;

/* ---------- POST /auth/login/otp  (web second factor) ---------- */
// No resend endpoint: to send a new code, POST /auth/login again with the same email + password.

export interface LoginOtpRequest {
  mfa_token: string;
  otp: string;
}
export type LoginOtpResponse = AuthSession & { mfa_required: false };

export interface OtpSendResponse {
  expires_in: number;
  resend_after: number;
}

/* ---------- POST /auth/otp/send + /auth/otp/verify  (mobile, AUTH-01) ---------- */

export interface OtpSendRequest {
  /** E.164, e.g. +919876543210 */
  phone: string;
}

export interface DeviceInfoDto {
  device_uid: string;
  /** WEB for the browser (employee web portal); accepted by the backend from migration 20261209000000_web_platform. */
  platform: "ANDROID" | "IOS" | "WEB";
  model: string | null;
  os_version: string | null;
  app_version: string;
  is_rooted: boolean;
  is_emulator: boolean;
}

/** device_uid: the browser client generates a UUID once and keeps it in localStorage (web stand-in for DEV-02). */
export interface OtpVerifyRequest {
  phone: string;
  otp: string;
  device: DeviceInfoDto;
}
export type OtpVerifyResponse = AuthSession;

/* ---------- POST /auth/refresh, POST /auth/logout ---------- */

export interface RefreshRequest {
  refresh_token: string;
}
export type RefreshResponse = AuthTokens;

export interface LogoutRequest {
  refresh_token: string;
}

/* ---------- GET /auth/me ---------- */

export interface MeShift {
  id: Id;
  name: string;
  /** "09:30" */
  start: string;
  end: string;
  grace_min: number;
  is_night_shift: boolean;
  week_off_days: number[];
  effective_from: string;
}

export interface MeResponse extends AuthUser {
  phone: string;
  email: string | null;
  designation: string | null;
  is_attendance_tracked: boolean;
  department: { id: Id; name: string; code: string } | null;
  manager: { id: Id; full_name: string; employee_code: string } | null;
  sites: { id: Id; code: string; name: string; geofence_type: "CIRCLE" | "POLYGON"; is_primary: boolean }[];
  shift: MeShift | null;
  app: { min_app_version: string; privacy_policy_version: string; privacy_policy_url: string | null };
  /** Phone sessions only. */
  device: { id: Id; status: DeviceStatus; platform: string; model: string | null } | null;
  device_status: DeviceStatus | null;
  privacy_consent: { version: string; accepted_at: IsoDateTime | null };
}
