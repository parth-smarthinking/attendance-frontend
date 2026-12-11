/** Dashboard payloads (BRD 7.6). Used by W2 Today dashboard. */

import type { AttendanceStatus, DepartmentRef, Id, IsoDate, IsoDateTime, ShiftRef, SiteRef, UserRef } from "./common";

/* ---------- GET /dashboard/today ---------- */

export interface DashboardTodayQuery {
  site_id?: Id;
  department_id?: Id;
}

/** One number per KPI card. */
export interface DashboardCounts {
  total_tracked: number;
  checked_in: number;
  late: number;
  not_yet_in: number;
  checked_out: number;
  absent: number;
  present_today: number;
  /** Not expected today: week off, holiday or approved leave. */
  off: number;
  /** Part of `off`: employees on approved leave. */
  on_leave: number;
  blocked_attempts: number;
}

/** One row of the "Today's attendance" table. */
export interface DashboardRow {
  attendance_day_id: Id | null;
  user: UserRef & { designation: string | null };
  department: DepartmentRef | null;
  shift: ShiftRef | null;
  site: SiteRef | null;
  status: AttendanceStatus | null;
  check_in_at: IsoDateTime | null;
  check_out_at: IsoDateTime | null;
  late_minutes: number;
  worked_minutes: number;
}

export interface DashboardTodayResponse {
  date: IsoDate;
  counts: DashboardCounts;
  rows: DashboardRow[];
}

/* ---------- GET /dashboard/trend  ("Attendance status · Last 10 days" chart; not in BRD, assumed) ---------- */

export interface DashboardTrendQuery {
  days?: number;
  site_id?: Id;
  department_id?: Id;
}

export interface DashboardTrendPoint {
  date: IsoDate;
  on_time: number;
  late: number;
  absent: number;
}

export type DashboardTrendResponse = DashboardTrendPoint[];
