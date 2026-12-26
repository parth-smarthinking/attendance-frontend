/**
 * Employee self-service payloads (BRD 7.3, screens M1–M9), used by the employee web pages
 * under /me. Same contract as the mobile app; the web client sends platform "WEB".
 */

import type { FaceVerificationStatusDto } from "./face";
import type {
  AttendanceStatus,
  DeviceStatus,
  ErrorCode,
  GeofenceType,
  Id,
  IsoDate,
  IsoDateTime,
  IsoMonth,
  LatLngDto,
  Platform,
  PunchType,
  SiteRef,
  TimeOfDay,
} from "./common";

/* ---------- GET /me/today  (M6 Home) ---------- */

export type TodayState = "NOT_CHECKED_IN" | "CHECKED_IN" | "CHECKED_OUT" | "WEEK_OFF" | "HOLIDAY" | "ON_LEAVE";

export interface MeSiteGeofence {
  id: Id;
  name: string;
  geofence_type: GeofenceType;
  center: LatLngDto;
  radius_m: number | null;
  polygon: LatLngDto[] | null;
  /** Per-site override of max_accuracy_m (SITE-04). */
  max_accuracy_m?: number | null;
  code?: string;
  is_primary?: boolean;
  timezone?: string;
  allowed_from?: TimeOfDay | null;
  allowed_to?: TimeOfDay | null;
}

export interface MeTodayResponse {
  /** Business date the card is for (yesterday while a night shift is still open). */
  date: IsoDate;
  server_time: IsoDateTime;
  shift: { id: Id; name: string; start: TimeOfDay; end: TimeOfDay; grace_min: number; is_night_shift: boolean } | null;
  is_week_off: boolean;
  holiday: { name: string } | null;
  state: TodayState;
  check_in_at: IsoDateTime | null;
  check_out_at: IsoDateTime | null;
  status: AttendanceStatus | null;
  late_minutes: number;
  worked_minutes: number;
  break_minutes: number;
  on_break: boolean;
  /** Assigned active sites, primary first. */
  sites: MeSiteGeofence[];
  limits: {
    max_accuracy_m: number;
    max_location_age_s: number;
    strict_accuracy_buffer?: number;
    ping_interval_min?: number;
    offline_punch_max_age_h?: number;
  };
  app?: { min_app_version: string; privacy_policy_version: string; privacy_policy_url: string | null };
  /** null when the session has no registered device. */
  device_status: DeviceStatus | null;
  /** Missing on servers from before face verification. */
  face_verification?: FaceVerificationStatusDto;
}

/* ---------- POST /attendance/check-in | /attendance/check-out  (multipart, M7) ---------- */

/**
 * FormData fields. Numbers and booleans travel as strings; `selfie` is the JPEG file part
 * (720 px wide, quality 0.6, SLF-02). The web client cannot detect mock GPS or root, so it
 * sends is_mocked=false, is_rooted=false and provider="browser".
 */
export interface PunchFormFields {
  idempotency_key: string;
  latitude: number;
  longitude: number;
  accuracy_m: number;
  altitude_m?: number;
  location_time: IsoDateTime;
  device_time: IsoDateTime;
  is_mocked: boolean;
  provider?: string;
  is_rooted: boolean;
}
export type PunchForm = PunchFormFields & { selfie: Blob };

/** Build the multipart body for check-in / check-out. */
export function toPunchFormData(form: PunchForm): FormData {
  const fd = new FormData();
  for (const [k, v] of Object.entries(form)) {
    if (v === undefined || k === "selfie") continue;
    fd.append(k, String(v));
  }
  fd.append("selfie", form.selfie, "selfie.jpg");
  return fd;
}

export interface CheckInResponse {
  punch_id: Id;
  punch_type: "CHECK_IN";
  server_time: IsoDateTime;
  site: { id: Id; name: string } | null;
  distance_from_site_m: number | null;
  status: AttendanceStatus;
  late_minutes: number;
  early_exit_minutes: number;
  /** null for a check-in. */
  worked_minutes: number | null;
}

export interface CheckOutResponse extends Omit<CheckInResponse, "punch_type" | "worked_minutes"> {
  punch_type: "CHECK_OUT";
  worked_minutes: number;
}

export type PunchResponse = CheckInResponse | CheckOutResponse;

/** `details` of a blocked 422, e.g. OUTSIDE_GEOFENCE. */
export interface PunchBlockedDetails {
  nearest_site?: string;
  distance_m?: number;
  accuracy_m?: number;
  max_accuracy_m?: number;
  opens_at?: TimeOfDay;
}

export interface PunchBlockedError {
  code: ErrorCode;
  message: string;
  details?: PunchBlockedDetails;
}

/* ---------- POST /attendance/client-events  (204) ---------- */

export type ClientEventType = "LOCATION_OFF" | "PERMISSION_DENIED" | "MOCK_LOCATION" | "DEVICE_COMPROMISED";

export interface ClientEventRequest {
  event: ClientEventType;
  attempt_type: "CHECK_IN" | "CHECK_OUT";
  device_time?: IsoDateTime;
  latitude?: number;
  longitude?: number;
  accuracy_m?: number;
  details?: Record<string, unknown>;
}

/* ---------- GET /me/attendance?month=YYYY-MM  (M8) ---------- */

export interface MeMonthQuery {
  month: IsoMonth;
}

/** One recorded day. Days with no record (future days, days before joining) are not returned. */
export interface MonthDayRow {
  date: IsoDate;
  status: AttendanceStatus;
  check_in_at: IsoDateTime | null;
  check_out_at: IsoDateTime | null;
  /** Check-in site name. */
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

export interface MonthAttendanceResponse {
  month: IsoMonth;
  days: MonthDayRow[];
  summary: MonthSummary;
}

/* ---------- GET /me/attendance/:date ---------- */

export interface MyPunch {
  id: Id;
  punch_type: PunchType | "BREAK_OUT" | "BREAK_IN";
  source: string;
  is_offline: boolean;
  synced_at: IsoDateTime | null;
  server_time: IsoDateTime;
  site: SiteRef | null;
  /** Private file; open it through GET /files/signed-url. null once retention deleted it. */
  selfie_key: string | null;
  /** False for a check-in / check-out that a later correction or HR edit replaced. */
  counted?: boolean;
}

export interface DayDetailResponse {
  date: IsoDate;
  status: AttendanceStatus;
  shift: { name: string } | null;
  shift_start_at: IsoDateTime | null;
  shift_end_at: IsoDateTime | null;
  check_in_at: IsoDateTime | null;
  check_out_at: IsoDateTime | null;
  check_in_site: SiteRef | null;
  check_out_site: SiteRef | null;
  worked_minutes: number;
  break_minutes: number;
  late_minutes: number;
  early_exit_minutes: number;
  is_auto_checkout: boolean;
  is_manually_edited: boolean;
  worked_on_off_day: boolean;
  remarks: string | null;
  punches: MyPunch[];
}

/* ---------- PATCH /me/device/push-token ---------- */

export interface PushTokenRequest {
  /** Expo push token (app) or Web Push subscription JSON (web; assumed). */
  push_token: string;
}

/* ---------- GET /me/profile  (M9) ---------- */

export interface ProfileResponse {
  id: Id;
  employee_code: string;
  full_name: string;
  phone: string;
  email: string | null;
  role: string;
  department: { id: Id; name: string } | null;
  manager: { id: Id; full_name: string } | null;
  designation: string | null;
  date_of_joining: IsoDate | null;
  /** Private file; open it through GET /files/signed-url. */
  profile_photo_key: string | null;
  sites: (SiteRef & { is_primary: boolean })[];
  /** Today's shift; left out when there is none. */
  shift?: { id: Id; name: string; start: TimeOfDay; end: TimeOfDay; effective_from: IsoDate; week_off_override: number[] | null } | null;
  device: { id: Id; status: DeviceStatus; model: string | null; platform: Platform; last_seen_at: IsoDateTime | null } | null;
}
