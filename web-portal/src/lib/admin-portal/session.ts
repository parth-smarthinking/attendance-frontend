"use client";

import {
  createApiClient,
  toTokenPair,
  type AuthSession,
  type AuthUser,
  type LoginResponse,
  type LoginOtpResponse,
  type MeResponse,
  type TokenPair,
} from "@/lib/api";
import { createStore } from "@/lib/local-store";
import type { Role } from "@/lib/types";

/**
 * Signed-in Admin / HR / Manager (web login, BRD AUTH-06). "Remember me" keeps the session in
 * localStorage; otherwise it lives in sessionStorage and ends when the tab closes.
 */
export interface AdminSession {
  tokens: TokenPair;
  user: AuthUser;
  /** GET /auth/me, loaded right after sign-in and on each page load. */
  profile: MeResponse | null;
}

const REMEMBER_KEY = "wt.admin.remember";
const remembered = () => localStorage.getItem(REMEMBER_KEY) !== "0";
const storage = () => (remembered() ? localStorage : sessionStorage);

export const adminSessionStore = createStore<AdminSession | null>("wt.admin.session", null, storage);

/** API client for admin pages: bearer token, refresh on 401, sign-out when the session ends. */
export const adminApi = createApiClient({
  getTokens: () => adminSessionStore.get()?.tokens ?? null,
  saveTokens: (tokens) => adminSessionStore.set((s) => (s ? { ...s, tokens } : s)),
  onSessionEnded: () => adminSessionStore.set(null),
});

/** Step 1: email + password. Returns an MFA challenge when the user has the OTP step on. */
export function passwordLogin(email: string, password: string) {
  return adminApi.post<LoginResponse>("/auth/login", { email: email.trim(), password }, { auth: false });
}

/** Step 2 (only with MFA): the 6-digit code sent to the user's mobile. */
export function otpLogin(mfaToken: string, otp: string) {
  return adminApi.post<LoginOtpResponse>("/auth/login/otp", { mfa_token: mfaToken, otp }, { auth: false });
}

/** Save the tokens and user, then load the full profile in the background. */
export function startAdminSession(res: AuthSession, remember: boolean) {
  // Move to the chosen storage and drop any copy left in the other one.
  localStorage.setItem(REMEMBER_KEY, remember ? "1" : "0");
  (remember ? sessionStorage : localStorage).removeItem("wt.admin.session");
  adminSessionStore.set({ tokens: toTokenPair(res), user: res.user, profile: null });
  void refreshAdminProfile();
}

export async function refreshAdminProfile() {
  try {
    const profile = await adminApi.get<MeResponse>("/auth/me");
    adminSessionStore.set((s) => (s ? { ...s, profile } : s));
  } catch {
    /* the header falls back to the login response; a dead session is cleared by the client */
  }
}

/** Revoke the session on the server, then forget it here even if that call fails. */
export async function logoutAdmin() {
  const s = adminSessionStore.get();
  try {
    if (s) await adminApi.post("/auth/logout", { refresh_token: s.tokens.refreshToken });
  } catch {
    /* already invalid on the server */
  } finally {
    adminSessionStore.set(null);
  }
}

export interface CurrentAdmin {
  id: string;
  name: string;
  email: string;
  role: Role;
  employeeCode: string;
}

const SIGNED_OUT: CurrentAdmin = { id: "", name: "", email: "", role: "ADMIN", employeeCode: "" };

export function toCurrentAdmin(s: AdminSession | null): CurrentAdmin {
  if (!s) return SIGNED_OUT;
  return {
    id: s.user.id,
    name: s.profile?.full_name ?? s.user.full_name,
    email: s.profile?.email ?? "",
    role: s.user.role,
    employeeCode: s.user.employee_code,
  };
}

/** The signed-in admin for headers, role checks and "requested by" fields. */
export function useCurrentAdmin(): CurrentAdmin {
  return toCurrentAdmin(adminSessionStore.use());
}

/** Read outside React (event handlers). */
export const getCurrentAdmin = () => toCurrentAdmin(adminSessionStore.get());
