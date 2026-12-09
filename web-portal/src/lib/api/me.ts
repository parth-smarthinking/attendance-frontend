/**
 * Employee self-service payloads (BRD 7.3, screens M1–M9), used by the employee web pages
 * under /me. Same contract as the mobile app; the web client sends platform "WEB".
 */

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

export type TodayState = "NOT_CHECKED_IN" | "CHECKED_IN" | "CHECKED_OUT" | "WEEK_OFF" | "HOLIDAY";

export interface MeSiteGeofence {
  id: Id;
  name: string;
  geofence_type: GeofenceType;
  center: LatLngDto;
  radius_m: number | null;
  polygon: LatLngDto[] | null;
  /** Per-site override of max_accuracy_m (SITE-04). */
  max_accuracy_m?: number | null;
}

export interface MeTodayResponse {
  date: IsoDate;
  shift: { name: string; start: TimeOfDay; end: TimeOfDay; grace_min: number; early_checkin_min?: number } | null;
  is_week_off: boolean;
  holiday: { name: string } | null;
  state: TodayState;
  check_in_at: IsoDateTime | null;
  check_out_at: IsoDateTime | null;
  /** Assumed: lets Home show today's site and status without a second call. */
  check_in_site?: SiteRef | null;
  status?: AttendanceStatus | null;
  late_minutes?: number;
  worked_minutes?: number;
  sites: MeSiteGeofence[];
  limits: { max_accuracy_m: number; max_location_age_s: number };
  device_status: DeviceStatus;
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
  site: { id: Id; name: string };
  distance_from_site_m: number;
  status: AttendanceStatus;
  late_minutes: number;
}

export interface CheckOutResponse extends Omit<CheckInResponse, "punch_type"> {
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

export type ClientEventType = "LOCATION_OFF" | "PERMISSION_DENIED" | "MOCK_LOCATION";

export interface ClientEventRequest {
  event: ClientEventType;
  attempt_type: PunchType;
  device_time: IsoDateTime;
  details: Record<string, unknown>;
}

/* ---------- GET /me/attendance?month=YYYY-MM  (M8) ---------- */

export interface MeMonthQuery {
  month: IsoMonth;
}

export interface MonthDayRow {
  date: IsoDate;
  /** null for future days */
  status: AttendanceStatus | null;
  check_in_at: IsoDateTime | null;
  check_out_at: IsoDateTime | null;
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
  month: IsoMonth;
  days: MonthDayRow[];
  summary: MonthSummary;
}

/* ---------- GET /me/attendance/:date ---------- */

export interface MyPunch {
  id: Id;
  punch_type: PunchType;
  source: "MOBILE" | "AUTO" | "MANUAL";
  server_time: IsoDateTime;
  site: SiteRef | null;
  distance_from_site_m: number | null;
  accuracy_m: number | null;
  selfie_url: string | null;
}

export interface DayDetailResponse extends MonthDayRow {
  shift: { name: string; start: TimeOfDay; end: TimeOfDay } | null;
  site: SiteRef | null;
  early_exit_minutes: number;
  is_manually_edited: boolean;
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
  full_name: string;
  employee_code: string;
  phone: string;
  email: string | null;
  designation: string | null;
  department: { id: Id; name: string } | null;
  manager: { id: Id; full_name: string } | null;
  photo_url: string | null;
  date_of_joining?: IsoDate | null;
  shift: { name: string; start: TimeOfDay; end: TimeOfDay; week_off_days: number[] } | null;
  sites: { id: Id; name: string; is_primary: boolean }[];
  device: { device_uid: string; model: string | null; platform: Platform; status: DeviceStatus } | null;
}
