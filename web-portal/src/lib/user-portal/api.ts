"use client";

/**
 * Employee self-service calls (BRD 7.2 and 7.3) for the /me pages, against attendance-backend.
 * Every call goes through employeeApi, which sends the session token plus X-Device-Id, so the
 * backend can check the browser is an approved device.
 */

import {
  toPunchFormData,
  type ClientEventRequest,
  type DayDetailResponse,
  type MeTodayResponse,
  type MonthAttendanceResponse,
  type ProfileResponse,
  type PunchForm,
  type PunchResponse,
} from "@/lib/api";
import { ApiError } from "@/lib/api/client";
import type { PunchType } from "@/lib/types";

import { employeeApi } from "./auth";

export { ApiError };

/** GET /me/today: the Home card, assigned sites with geofences, and location limits. */
export const getToday = () => employeeApi.get<MeTodayResponse>("/me/today");

/** POST /attendance/check-in | check-out (multipart with the selfie). Blocked punches throw an ApiError (422). */
export const punch = (type: Extract<PunchType, "CHECK_IN" | "CHECK_OUT">, form: PunchForm) =>
  employeeApi.post<PunchResponse>(type === "CHECK_IN" ? "/attendance/check-in" : "/attendance/check-out", toPunchFormData(form));

/** POST /attendance/client-events: a punch the browser refused before sending (location off, permission denied). */
export const clientEvent = (ev: ClientEventRequest) => employeeApi.post<void>("/attendance/client-events", ev);

/** GET /me/attendance?month=YYYY-MM: recorded days and the month summary. */
export const getMonth = (month: string) => employeeApi.get<MonthAttendanceResponse>("/me/attendance", { query: { month } });

/** GET /me/attendance/:date: one day with its punches. NOT_FOUND when there's no record. */
export const getDay = (date: string) => employeeApi.get<DayDetailResponse>(`/me/attendance/${date}`);

/** GET /me/profile */
export const getProfile = () => employeeApi.get<ProfileResponse>("/me/profile");

/** One in-shift location sample (POST /me/pings). lat/lng/accuracy only when location is on. */
export interface Ping {
  lat?: number;
  lng?: number;
  accuracy_m?: number;
  is_mocked: boolean;
  location_enabled: boolean;
  battery_pct?: number;
  captured_at: string;
}

/** POST /me/pings: up to 50 pings; only accepted while checked in on an approved device. */
export const sendPings = (pings: Ping[]) =>
  employeeApi.post<{ accepted: number; skipped: number; ping_interval_min: number }>("/me/pings", { pings });

/** A 5-minute link to one of the employee's own private files (selfie, profile photo). */
export const signedUrl = async (key: string) =>
  (await employeeApi.get<{ url: string; expires_in: number }>("/files/signed-url", { query: { key } })).url;
