/** Enums and shapes from the BRD (sections 5.4, 6.1 and 7). */

export type AttendanceStatus =
  'PRESENT' | 'LATE' | 'HALF_DAY' | 'ABSENT' | 'MISSED_CHECKOUT' | 'WEEK_OFF' | 'HOLIDAY';

export type DeviceStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'REVOKED';
export type Platform = 'ANDROID' | 'IOS';
export type PunchType = 'CHECK_IN' | 'CHECK_OUT';
export type GeofenceType = 'CIRCLE' | 'POLYGON';
export type TodayState = 'NOT_CHECKED_IN' | 'CHECKED_IN' | 'CHECKED_OUT' | 'WEEK_OFF' | 'HOLIDAY';
export type ClientEvent = 'LOCATION_OFF' | 'PERMISSION_DENIED' | 'MOCK_LOCATION';

export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'OTP_INVALID'
  | 'OTP_EXPIRED'
  | 'OTP_LOCKED'
  | 'FORBIDDEN'
  | 'USER_INACTIVE'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'DEVICE_NOT_APPROVED'
  | 'DEVICE_COMPROMISED'
  | 'MOCK_LOCATION'
  | 'STALE_LOCATION'
  | 'LOW_ACCURACY'
  | 'OUTSIDE_GEOFENCE'
  | 'OUTSIDE_SHIFT_WINDOW'
  | 'ALREADY_CHECKED_IN'
  | 'NOT_CHECKED_IN'
  | 'SELFIE_REQUIRED'
  | 'SELFIE_INVALID'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR'
  | 'NETWORK_ERROR';

export interface ApiErrorBody {
  error: { code: ErrorCode; message: string; details?: Record<string, unknown> };
}

export interface DataResponse<T> {
  data: T;
}

export interface DeviceInfo {
  device_uid: string;
  platform: Platform;
  model: string | null;
  os_version: string | null;
  app_version: string;
  is_rooted: boolean;
  is_emulator: boolean;
}

export interface AuthUser {
  id: string;
  full_name: string;
  employee_code: string;
  role: 'SUPER_ADMIN' | 'ADMIN' | 'MANAGER' | 'EMPLOYEE';
}

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  expires_in: number;
}

export interface SiteGeofence {
  id: string;
  name: string;
  geofence_type: GeofenceType;
  center: { lat: number; lng: number };
  radius_m: number | null;
  polygon: { lat: number; lng: number }[] | null;
}

export interface TodayResponse {
  date: string;
  shift: { name: string; start: string; end: string; grace_min: number } | null;
  is_week_off: boolean;
  holiday: { name: string } | null;
  state: TodayState;
  check_in_at: string | null;
  check_out_at: string | null;
  sites: SiteGeofence[];
  limits: { max_accuracy_m: number; max_location_age_s: number };
  device_status: DeviceStatus;
}

/* ---------- POST /auth/otp/send, POST /auth/otp/verify ---------- */

export interface OtpSendRequest {
  /** E.164, e.g. +919876543210 */
  phone: string;
}

export interface OtpSendResponse {
  expires_in: number;
  resend_after: number;
}

export interface OtpVerifyRequest {
  phone: string;
  otp: string;
  device: DeviceInfo;
}

export interface OtpVerifyResponse extends AuthTokens {
  user: AuthUser;
  device_status: DeviceStatus;
}

/* ---------- POST /auth/refresh, POST /auth/logout ---------- */

export interface RefreshRequest {
  refresh_token: string;
}

export interface LogoutRequest {
  refresh_token: string;
}

/* ---------- POST /attendance/check-in | check-out (multipart/form-data) ---------- */

/** FormData fields. Booleans and numbers are sent as strings; selfie is a jpeg file part. */
export interface PunchForm {
  idempotency_key: string;
  latitude: number;
  longitude: number;
  accuracy_m: number;
  altitude_m?: number;
  /** GPS fix time, ISO */
  location_time: string;
  device_time: string;
  is_mocked: boolean;
  provider?: string;
  is_rooted: boolean;
  selfie: { uri: string; name: string; type: 'image/jpeg' };
}

export interface CheckInResponse {
  punch_id: string;
  punch_type: 'CHECK_IN';
  server_time: string;
  site: { id: string; name: string };
  distance_from_site_m: number;
  status: AttendanceStatus;
  late_minutes: number;
}

export interface CheckOutResponse extends Omit<CheckInResponse, 'punch_type'> {
  punch_type: 'CHECK_OUT';
  worked_minutes: number;
}

/** details of a blocked 422, e.g. OUTSIDE_GEOFENCE */
export interface PunchBlockedDetails {
  nearest_site?: string;
  distance_m?: number;
  accuracy_m?: number;
  max_accuracy_m?: number;
  opens_at?: string;
}

/* ---------- POST /attendance/client-events  (204) ---------- */

export interface ClientEventRequest {
  event: ClientEvent;
  attempt_type: PunchType;
  device_time: string;
  details: Record<string, unknown>;
}

/* ---------- GET /me/attendance?month=YYYY-MM ---------- */

export interface MonthDayRow {
  date: string;
  status: AttendanceStatus | null;
  check_in_at: string | null;
  check_out_at: string | null;
  worked_minutes: number;
  late_minutes: number;
  is_auto_checkout: boolean;
  holiday_name: string | null;
}

export interface MonthSummary {
  present: number;
  late: number;
  half_day: number;
  absent: number;
  missed_checkout: number;
  week_off: number;
  holiday: number;
  total_worked_minutes: number;
}

export interface MonthAttendanceResponse {
  month: string;
  days: MonthDayRow[];
  summary: MonthSummary;
}

/* ---------- GET /me/attendance/:date ---------- */

export interface MyPunch {
  id: string;
  punch_type: PunchType;
  source: 'MOBILE' | 'AUTO' | 'MANUAL';
  server_time: string;
  site: { id: string; name: string } | null;
  distance_from_site_m: number | null;
  accuracy_m: number | null;
  selfie_url: string | null;
}

export interface DayDetailResponse extends MonthDayRow {
  shift: { name: string; start: string; end: string } | null;
  early_exit_minutes: number;
  is_manually_edited: boolean;
  punches: MyPunch[];
}

/* ---------- PATCH /me/device/push-token ---------- */

export interface PushTokenRequest {
  push_token: string;
}

/* ---------- GET /me/profile ---------- */

export interface ProfileResponse {
  id: string;
  full_name: string;
  employee_code: string;
  phone: string;
  email: string | null;
  designation: string | null;
  department: { id: string; name: string } | null;
  manager: { id: string; full_name: string } | null;
  photo_url: string | null;
  shift: { name: string; start: string; end: string; week_off_days: number[] } | null;
  sites: { id: string; name: string; is_primary: boolean }[];
  device: { model: string | null; platform: Platform; status: DeviceStatus } | null;
}
