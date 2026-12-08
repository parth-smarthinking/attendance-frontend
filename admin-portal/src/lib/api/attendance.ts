/** Attendance-day payloads (BRD 7.6). Used by W3 Attendance list and W4 Attendance day. */

import type {
  AttendanceStatus,
  DateRangeQuery,
  DepartmentRef,
  Id,
  IsoDate,
  IsoDateTime,
  ListQuery,
  ShiftRef,
  SiteRef,
  UserRef,
} from "./common";
import type { PunchDto } from "./punches";
import type { SiteGeofenceDto } from "./sites";

/* ---------- GET /attendance ---------- */

export interface AttendanceListQuery extends ListQuery, DateRangeQuery {
  user_id?: Id;
  site_id?: Id;
  department_id?: Id;
  status?: AttendanceStatus;
  is_late?: boolean;
  is_auto_checkout?: boolean;
}

export interface AttendanceDayDto {
  id: Id;
  user: UserRef & { designation: string | null };
  department: DepartmentRef | null;
  attendance_date: IsoDate;
  shift: ShiftRef | null;
  shift_start_at: IsoDateTime | null;
  shift_end_at: IsoDateTime | null;
  check_in_at: IsoDateTime | null;
  check_out_at: IsoDateTime | null;
  check_in_site: SiteRef | null;
  check_out_site: SiteRef | null;
  status: AttendanceStatus;
  worked_minutes: number;
  late_minutes: number;
  early_exit_minutes: number;
  overtime_minutes: number;
  is_late: boolean;
  is_early_exit: boolean;
  is_auto_checkout: boolean;
  is_manually_edited: boolean;
  worked_on_off_day: boolean;
  remarks: string | null;
  check_in_punch_id: Id | null;
  check_out_punch_id: Id | null;
}

/* ---------- GET /attendance/:id ---------- */

/** Day with its punches (selfies as 5-minute signed URLs) and the sites to draw on the map. */
export interface AttendanceDayDetailDto extends AttendanceDayDto {
  punches: PunchDto[];
  sites: SiteGeofenceDto[];
}

/* ---------- PATCH /attendance/:id  (Admin manual edit; reason required) ---------- */

export interface AttendanceEditRequest {
  check_in_at?: IsoDateTime | null;
  check_out_at?: IsoDateTime | null;
  status?: AttendanceStatus;
  reason: string;
}
export type AttendanceEditResponse = AttendanceDayDto;
