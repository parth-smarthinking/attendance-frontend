/**
 * Shared wire types for the backend API (BRD section 7.1 and 5.4).
 *
 * The API speaks snake_case JSON under /api/v1. Timestamps are ISO-8601 UTC strings,
 * business dates are YYYY-MM-DD (Asia/Kolkata) and times of day are HH:mm.
 */

import type {
  AttendanceStatus,
  DeviceStatus,
  GeofenceType,
  Platform,
  PunchType,
  Role,
} from "@/lib/types";

export type Id = string;
/** ISO-8601 UTC timestamp, e.g. 2026-12-04T03:45:00Z */
export type IsoDateTime = string;
/** Business date, YYYY-MM-DD */
export type IsoDate = string;
/** Month, YYYY-MM */
export type IsoMonth = string;
/** Time of day, HH:mm (24 h) */
export type TimeOfDay = string;

/* ---------- envelopes ---------- */

/** Single object response: { "data": {...} } */
export interface DataResponse<T> {
  data: T;
}

export interface ListMeta {
  page: number;
  limit: number;
  total: number;
}

/** List response: { "data": [...], "meta": { page, limit, total } } */
export interface ListResponse<T> {
  data: T[];
  meta: ListMeta;
}

/** Query params every list endpoint accepts. limit max 100. sort like "-created_at". */
export interface ListQuery {
  page?: number;
  limit?: number;
  sort?: string;
  search?: string;
}

export interface DateRangeQuery {
  from?: IsoDate;
  to?: IsoDate;
}

/* ---------- errors (BRD 5.4) ---------- */

/** Error codes the backend returns (attendance-backend src/common/errors/error-codes.ts). */
export type ErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "OTP_INVALID"
  | "OTP_EXPIRED"
  | "INVALID_CREDENTIALS"
  | "MFA_REQUIRED"
  | "FORBIDDEN"
  | "USER_INACTIVE"
  | "NOT_FOUND"
  | "APP_UPDATE_REQUIRED"
  | "CONFLICT"
  | "DEVICE_NOT_APPROVED"
  | "DEVICE_COMPROMISED"
  | "MOCK_LOCATION"
  | "STALE_LOCATION"
  | "LOW_ACCURACY"
  | "OUTSIDE_GEOFENCE"
  | "OUTSIDE_SHIFT_WINDOW"
  | "ALREADY_CHECKED_IN"
  | "NOT_CHECKED_IN"
  | "SELFIE_REQUIRED"
  | "SELFIE_INVALID"
  | "OFFLINE_TOO_OLD"
  | "FACE_MISMATCH"
  | "FACE_NOT_VERIFIED"
  | "FACE_NOT_CLEAR"
  | "FACE_CHALLENGE_EXPIRED"
  | "LIVENESS_FAILED"
  | "RATE_LIMITED"
  | "OTP_LOCKED"
  | "INTERNAL_ERROR";

export interface FieldError {
  field: string;
  message: string;
}

/** Every error: { "error": { code, message, details } }. VALIDATION_ERROR lists fields. */
export interface ApiErrorBody {
  error: {
    code: ErrorCode;
    message: string;
    /** VALIDATION_ERROR: one message per invalid field. RATE_LIMITED / OTP_LOCKED: retry_after (s). OTP_INVALID: attempts_left. */
    details?: { fields?: string[]; retry_after?: number; attempts_left?: number } & Record<string, unknown>;
  };
}

/* ---------- small shared shapes ---------- */

export interface LatLngDto {
  lat: number;
  lng: number;
}

/** Body of approve / reject / revoke style actions. */
export interface RemarkRequest {
  remark?: string | null;
}

/** Compact person reference embedded in other objects. */
export interface UserRef {
  id: Id;
  full_name: string;
  employee_code: string;
  photo_url?: string | null;
}

export interface DepartmentRef {
  id: Id;
  name: string;
  code: string;
}

export interface SiteRef {
  id: Id;
  name: string;
  code?: string;
}

export interface ShiftRef {
  id: Id;
  name: string;
  start_time: TimeOfDay;
  end_time: TimeOfDay;
}

export type {
  AttendanceStatus,
  DeviceStatus,
  GeofenceType,
  Platform,
  PunchType,
  Role,
};
