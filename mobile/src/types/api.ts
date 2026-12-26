/** Shapes of the backend API (attendance-backend, /api/v1). Field names are exactly as the server sends them. */

export type AttendanceStatus =
  'PRESENT' | 'LATE' | 'HALF_DAY' | 'ABSENT' | 'MISSED_CHECKOUT' | 'WEEK_OFF' | 'HOLIDAY' | 'ON_LEAVE';

export type DeviceStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'REVOKED';
export type Platform = 'ANDROID' | 'IOS';
export type PunchType = 'CHECK_IN' | 'CHECK_OUT' | 'BREAK_OUT' | 'BREAK_IN';
export type PunchSource = 'MOBILE' | 'AUTO' | 'MANUAL' | 'OFFLINE_SYNC' | 'REGULARIZATION';
export type GeofenceType = 'CIRCLE' | 'POLYGON';
export type TodayState = 'NOT_CHECKED_IN' | 'CHECKED_IN' | 'CHECKED_OUT' | 'ON_LEAVE' | 'HOLIDAY' | 'WEEK_OFF';
export type ClientEvent = 'LOCATION_OFF' | 'PERMISSION_DENIED' | 'MOCK_LOCATION' | 'DEVICE_COMPROMISED';
export type RequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
export type HalfDayPart = 'FIRST_HALF' | 'SECOND_HALF';
export type RegType = 'MISSED_CHECK_IN' | 'MISSED_CHECK_OUT' | 'WRONG_TIME';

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
  | 'APP_UPDATE_REQUIRED'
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
  | 'OFFLINE_TOO_OLD'
  | 'FACE_MISMATCH'
  | 'FACE_NOT_VERIFIED'
  | 'FACE_NOT_CLEAR'
  | 'FACE_CHALLENGE_EXPIRED'
  | 'LIVENESS_FAILED'
  | 'RATE_LIMITED'
  | 'SERVICE_UNAVAILABLE'
  | 'INTERNAL_ERROR'
  | 'NETWORK_ERROR';

export interface ApiErrorBody {
  error: { code: ErrorCode; message: string; details?: Record<string, unknown> };
}

export interface DataResponse<T> {
  data: T;
}

export interface PageResponse<T> {
  data: T[];
  meta: { page: number; limit: number; total: number };
}

/* ------------------------------------------------------------------ auth -- */

export interface MobileConfig {
  min_app_version: string;
  privacy_policy_version: string;
  privacy_policy_url: string | null;
}

export interface DeviceInfo {
  device_uid: string;
  platform: Platform;
  model?: string;
  os_version?: string;
  app_version?: string;
  is_rooted: boolean;
  is_emulator: boolean;
}

export interface AuthUser {
  id: string;
  full_name: string;
  employee_code: string;
  role: 'SUPER_ADMIN' | 'ADMIN' | 'EMPLOYEE';
}

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  expires_in: number;
}

export interface OtpSendResponse {
  expires_in: number;
  resend_after: number;
}

/** One guided photo. Left and right are the person's own. */
export type FaceStep = 'CENTER' | 'LEFT' | 'RIGHT';

/** The photos to take, in this order. A refused photo can be taken again with the same challenge. */
export interface FaceChallenge {
  challenge_id: string;
  steps: FaceStep[];
  expires_in: number;
}

/** POST /auth/face/start: OTP = no face step needed on this phone. */
export type FaceStart = { step: 'OTP' } | ({ step: 'FACE' } & FaceChallenge);

/** Only an ACTIVE (approved) face can check in while `required`. */
export interface FaceVerification {
  required: boolean;
  status: 'NOT_ENROLLED' | 'PENDING' | 'ACTIVE' | 'REJECTED' | 'RESET';
  can_submit: boolean;
  /** why an admin rejected the photos */
  remark: string | null;
}

export interface OtpVerifyResponse extends AuthTokens {
  user: AuthUser;
  device_status: DeviceStatus;
}

export interface MyShift {
  id: string;
  name: string;
  start: string;
  end: string;
  grace_min: number;
  is_night_shift: boolean;
  week_off_days: number[];
  effective_from: string;
}

/** GET /auth/me */
export interface Me extends AuthUser {
  phone: string;
  email: string | null;
  designation: string | null;
  is_attendance_tracked: boolean;
  department: { id: string; name: string; code: string } | null;
  manager: { id: string; full_name: string; employee_code: string } | null;
  sites: { id: string; code: string; name: string; geofence_type: GeofenceType; is_primary: boolean }[];
  shift: MyShift | null;
  app: MobileConfig;
  device: { id: string; status: DeviceStatus; platform: Platform; model: string | null } | null;
  device_status: DeviceStatus | null;
  privacy_consent: { version: string; accepted_at: string | null };
}

/* ------------------------------------------------------------ attendance -- */

export interface LatLng {
  lat: number;
  lng: number;
}

export interface SiteGeofence {
  id: string;
  code: string;
  name: string;
  geofence_type: GeofenceType;
  center: LatLng;
  radius_m: number | null;
  polygon: LatLng[] | null;
  max_accuracy_m: number | null;
  is_primary: boolean;
  timezone: string;
  allowed_from: string | null;
  allowed_to: string | null;
}

/** GET /me/today */
export interface Today {
  date: string;
  server_time: string;
  shift: { id: string; name: string; start: string; end: string; grace_min: number; is_night_shift: boolean } | null;
  is_week_off: boolean;
  holiday: { name: string } | null;
  state: TodayState;
  check_in_at: string | null;
  check_out_at: string | null;
  status: AttendanceStatus | null;
  late_minutes: number;
  worked_minutes: number;
  break_minutes: number;
  /** Checked out between sessions today. */
  away_minutes?: number;
  /** Checked out, and may check in again today (another session). */
  can_check_in_again?: boolean;
  sessions?: { check_in_at: string; check_out_at: string | null }[];
  on_break: boolean;
  sites: SiteGeofence[];
  /** Today's approved trip. Check-in is also allowed at its places, sent with fences like the sites'. */
  travel?: { id: string; purpose: string; start_date: string; end_date: string; places: SiteGeofence[] } | null;
  limits: {
    max_accuracy_m: number;
    max_location_age_s: number;
    strict_accuracy_buffer: boolean;
    ping_interval_min: number;
    offline_punch_max_age_h: number;
  };
  app: MobileConfig;
  device_status: DeviceStatus | null;
  /** Missing on servers from before face verification. */
  face_verification?: FaceVerification;
}

/** Fields of one punch (multipart). */
export interface PunchFix {
  idempotency_key: string;
  latitude: number;
  longitude: number;
  accuracy_m: number;
  altitude_m?: number;
  location_time: string;
  device_time: string;
  is_mocked: boolean;
  is_rooted: boolean;
  provider?: string;
  /** Phone battery 0-100, for admins. */
  battery_pct?: number;
}

export interface PunchResult {
  punch_id: string;
  punch_type: PunchType;
  server_time: string;
  site: { id: string; name: string } | null;
  distance_from_site_m: number | null;
  status: AttendanceStatus;
  late_minutes: number;
  early_exit_minutes: number;
  worked_minutes: number | null;
}

export interface MonthDay {
  date: string;
  status: AttendanceStatus;
  check_in_at: string | null;
  check_out_at: string | null;
  site: string | null;
  worked_minutes: number;
  late_minutes: number;
  is_auto_checkout: boolean;
}

export interface MonthSummary {
  present: number;
  late: number;
  half_day: number;
  absent: number;
  missed_checkout: number;
  week_off: number;
  holiday: number;
  on_leave: number;
  total_minutes: number;
}

/** GET /me/holidays?from&to: company-wide holidays and those of the employee's sites. */
export interface Holiday {
  date: string;
  name: string;
  is_optional: boolean;
}

/** GET /me/attendance?month=YYYY-MM */
export interface MonthAttendance {
  month: string;
  days: MonthDay[];
  summary: MonthSummary;
}

export interface DayPunch {
  id: string;
  punch_type: PunchType;
  source: PunchSource;
  is_offline: boolean;
  synced_at: string | null;
  server_time: string;
  site: { id: string; name: string } | null;
  selfie_key: string | null;
}

/** GET /me/attendance/:date */
export interface DayDetail {
  date: string;
  status: AttendanceStatus;
  shift: { name: string } | null;
  shift_start_at: string | null;
  shift_end_at: string | null;
  check_in_at: string | null;
  check_out_at: string | null;
  check_in_site: { id: string; name: string } | null;
  check_out_site: { id: string; name: string } | null;
  worked_minutes: number;
  break_minutes: number;
  late_minutes: number;
  early_exit_minutes: number;
  is_auto_checkout: boolean;
  is_manually_edited: boolean;
  worked_on_off_day: boolean;
  remarks: string | null;
  punches: DayPunch[];
}

/** GET /me/profile */
export interface Profile {
  id: string;
  employee_code: string;
  full_name: string;
  phone: string;
  email: string | null;
  role: AuthUser['role'];
  department: { id: string; name: string; code: string } | null;
  manager: { id: string; full_name: string; employee_code: string } | null;
  designation: string | null;
  date_of_joining: string | null;
  profile_photo_key: string | null;
  sites: { id: string; code: string; name: string; is_primary: boolean }[];
  shift: { id: string; name: string; start: string; end: string; effective_from: string; week_off_override: number[] | null } | null;
  device: { id: string; status: DeviceStatus; model: string | null; platform: Platform; last_seen_at: string | null } | null;
}

/* ----------------------------------------------------------------- leave -- */

/** Nested people objects in leave and regularization rows are camelCase on the server. */
export interface PersonRef {
  id: string;
  fullName: string;
  employeeCode: string;
}

export interface LeaveType {
  id: string;
  code: string;
  name: string;
  is_paid: boolean;
  yearly_quota: number;
  carry_forward_max: number;
  allow_half_day: boolean;
  requires_attachment_after_days: number | null;
  is_active: boolean;
}

export interface LeaveBalance {
  id: string;
  leave_type: LeaveType;
  year: number;
  opening: number;
  credited: number;
  used: number;
  adjusted: number;
  balance: number;
}

export interface LeaveRequest {
  id: string;
  leave_type: LeaveType;
  from_date: string;
  to_date: string;
  is_half_day: boolean;
  half_day_part: HalfDayPart | null;
  days: number;
  reason: string;
  attachment_key: string | null;
  status: RequestStatus;
  approver: PersonRef | null;
  approver_remark: string | null;
  decided_at: string | null;
  created_at: string;
}

/* -------------------------------------------------------- regularization -- */

export interface Regularization {
  id: string;
  attendance_date: string;
  reg_type: RegType;
  requested_check_in: string | null;
  requested_check_out: string | null;
  site: { id: string; name: string } | null;
  reason: string;
  status: RequestStatus;
  approver: PersonRef | null;
  approver_remark: string | null;
  decided_at: string | null;
  created_at: string;
}

/* --------------------------------------------------------- notifications -- */

export interface Notice {
  id: string;
  type: string;
  title: string;
  body: string;
  data: Record<string, unknown> | null;
  read_at: string | null;
  created_at: string;
}

export interface NoticePage extends PageResponse<Notice> {
  unread_count: number;
}

/* -------------------------------------------------------------- tracking -- */

export interface Ping {
  lat?: number;
  lng?: number;
  accuracy_m?: number;
  is_mocked: boolean;
  location_enabled: boolean;
  battery_pct?: number;
  captured_at: string;
}

/* ---------------------------------------------------------------- travel -- */

export interface TravelDestination {
  id: string;
  seq: number;
  /** One of the company's sites; null for any other place. */
  site: { id: string; code: string; name: string } | null;
  name: string;
  address: string | null;
  /** How close counts as "at this place" for check-in (other places only). */
  radius_m: number;
  lat: number | null;
  lng: number | null;
}

/** A trip the employee asked to make. While an approved trip covers a day, check-in is also allowed at its places. */
export interface TravelRequest {
  id: string;
  start_date: string;
  end_date: string;
  purpose: string;
  status: RequestStatus;
  approver: { id: string; full_name: string; employee_code: string } | null;
  approver_remark: string | null;
  decided_at: string | null;
  created_at: string;
  destinations: TravelDestination[];
}

/** A place in a new travel request: a site, or another place with its position. */
export type IssueCategory = 'APP_PROBLEM' | 'ATTENDANCE' | 'LOCATION' | 'DEVICE' | 'OTHER';
export type IssueStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';

/** "Report an issue" (POST /me/issues). */
export interface IssueReport {
  id: string;
  category: IssueCategory;
  description: string;
  status: IssueStatus;
  admin_remark: string | null;
  handled_by: { id: string; full_name: string } | null;
  resolved_at: string | null;
  created_at: string;
}

/** A site an employee may ask to visit (GET /me/travel/sites). */
export interface TravelSite {
  id: string;
  name: string;
  code: string;
  address: string | null;
}

export type NewTravelDestination =
  | { site_id: string; name?: string }
  | { name: string; address?: string; lat: number; lng: number; radius_m: number };
