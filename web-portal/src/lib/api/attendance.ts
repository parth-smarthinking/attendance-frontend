/** Attendance-day payloads (BRD 7.6). Used by W3 Attendance list and W4 Attendance day. */

import type { AttendanceStatus, DateRangeQuery, Id, IsoDate, IsoDateTime, ListQuery, PunchType, SiteRef } from "./common";
import type { Platform, PunchReview, PunchSource } from "@/lib/types";

/* ---------- GET /attendance ---------- */

export interface AttendanceListQuery extends ListQuery, DateRangeQuery {
  user_id?: Id;
  site_id?: Id;
  department_id?: Id;
  /** One or more, comma separated. */
  status?: AttendanceStatus | AttendanceStatus[];
  is_late?: boolean;
  is_manually_edited?: boolean;
}

export interface AttendanceDayDto {
  id: Id;
  date: IsoDate;
  user: { id: Id; employee_code: string; full_name: string; profile_photo_key: string | null };
  department: { id: Id; name: string } | null;
  shift: { id: Id; name: string } | null;
  check_in_at: IsoDateTime | null;
  check_out_at: IsoDateTime | null;
  check_in_site: SiteRef | null;
  check_out_site: SiteRef | null;
  status: AttendanceStatus;
  worked_minutes: number;
  break_minutes: number;
  late_minutes: number;
  early_exit_minutes: number;
  overtime_minutes: number;
  flags: {
    is_late: boolean;
    is_early_exit: boolean;
    is_auto_checkout: boolean;
    is_manually_edited: boolean;
    worked_on_off_day: boolean;
  };
}

/* ---------- GET /attendance/:id ---------- */

export interface AttendanceDayPunchDto {
  id: Id;
  punch_type: PunchType;
  source: PunchSource;
  is_offline: boolean;
  synced_at: IsoDateTime | null;
  server_time: IsoDateTime;
  device_time: IsoDateTime | null;
  location_time: IsoDateTime | null;
  time_mismatch: boolean;
  site: SiteRef | null;
  distance_from_site_m: number | null;
  accuracy_m: number | null;
  latitude: number | null;
  longitude: number | null;
  device: { model: string | null; platform: Platform } | null;
  review_status: PunchReview;
  review_remark: string | null;
  reviewed_at: IsoDateTime | null;
  selfie_key: string | null;
  /** Short-lived signed link (SLF-04). */
  selfie_url: string | null;
  /** Phone battery at the punch, 0-100 (admins only). */
  battery_pct?: number | null;
}

export interface AttendanceDayDetailDto extends AttendanceDayDto {
  profile_photo_url: string | null;
  shift_start_at: IsoDateTime | null;
  shift_end_at: IsoDateTime | null;
  remarks: string | null;
  is_finalized: boolean;
  /** Minutes checked out between sessions (check out, then check in again). Not worked. */
  away_minutes?: number;
  punches: AttendanceDayPunchDto[];
  map: {
    sites: { id: Id; lat: number; lng: number; polygon: { lat: number; lng: number }[] | null }[];
    points: { punch_id: Id; punch_type: PunchType; lat: number; lng: number; accuracy_m: number | null }[];
  };
}

/* ---------- PATCH /attendance/:id  (Admin manual edit; reason required) ---------- */

/** Times are added as MANUAL punches; the reason (3-255 characters) is audited. */
export interface AttendanceEditRequest {
  check_in_at?: IsoDateTime;
  check_out_at?: IsoDateTime;
  status?: AttendanceStatus;
  reason: string;
}
export type AttendanceEditResponse = AttendanceDayDetailDto;
