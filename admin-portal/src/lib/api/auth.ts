/** Auth payloads (BRD 7.2, AUTH-01…08). Used by the W1 login screen and the session. */

import type { DepartmentRef, DeviceStatus, Id, IsoDateTime, Role, ShiftRef, SiteRef } from "./common";

/* ---------- POST /auth/login  (web: email + password, AUTH-06) ---------- */

export interface LoginRequest {
  email: string;
  password: string;
  /** Longer refresh-token lifetime when ticked ("Keep me signed in"). Assumed; confirm with backend. */
  remember_me?: boolean;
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
}

export interface AuthSession extends AuthTokens {
  user: AuthUser;
  /** Only present for mobile logins. */
  device_status?: DeviceStatus;
}

/**
 * The second factor is optional (AUTH-06). When it is on, login returns a challenge instead
 * of tokens and the portal shows the OTP step. The BRD does not fix this shape: assumed.
 */
export interface LoginOtpChallenge {
  otp_required: true;
  challenge_id: string;
  /** e.g. "+91 98••• ••210" for the "code sent to" line */
  phone_masked: string;
  expires_in: number;
  resend_after: number;
}

export type LoginResponse = AuthSession | LoginOtpChallenge;

export const isOtpChallenge = (r: LoginResponse): r is LoginOtpChallenge =>
  (r as LoginOtpChallenge).otp_required === true;

/* ---------- POST /auth/login/otp/verify  (web second factor; assumed path) ---------- */

export interface LoginOtpVerifyRequest {
  challenge_id: string;
  otp: string;
}
export type LoginOtpVerifyResponse = AuthSession;

/* ---------- POST /auth/login/otp/resend  (web second factor; assumed path) ---------- */

export interface LoginOtpResendRequest {
  challenge_id: string;
}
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
  /** WEB for the browser client (assumed; backend must accept it). */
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

/* ---------- POST /auth/password/forgot  ("Forgot password?" link; not in BRD, assumed) ---------- */

export interface ForgotPasswordRequest {
  email: string;
}

/* ---------- GET /auth/me ---------- */

export interface MeResponse {
  id: Id;
  full_name: string;
  employee_code: string;
  role: Role;
  email: string | null;
  phone: string;
  designation: string | null;
  photo_url: string | null;
  department: DepartmentRef | null;
  sites: (SiteRef & { is_primary: boolean })[];
  shift: ShiftRef | null;
  last_login_at: IsoDateTime | null;
}
