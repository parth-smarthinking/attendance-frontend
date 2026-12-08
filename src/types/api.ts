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
