/**
 * Analytics payloads (Phase 3, BRD 10.4 W22, ANL-01): attendance, late and blocked-attempt trends
 * by month, and a department comparison. Admin and Super Admin see everyone; a Manager gets their
 * own team (the server decides from the token).
 *
 * attendance % = (present + late + missed check-out + half day x 0.5) / working days, where
 * working days leave out week off, holiday and approved leave. late % = late days / days attended.
 * Both are null when there is nothing to divide by.
 */

import type { Id } from "./common";

/* ---------- GET /analytics/overview ---------- */

export interface AnalyticsOverviewQuery {
  /** YYYY-MM-DD. Default: the first day of the month 11 months before `to`. */
  from?: string;
  /** YYYY-MM-DD. Default: today. The range can span at most 400 days. */
  to?: string;
  department_id?: Id;
  site_id?: Id;
}

export interface AnalyticsRatesDto {
  attendance_pct: number | null;
  late_pct: number | null;
  late_count: number;
  working_days: number;
  attended_days: number;
}

export interface AnalyticsOverviewDto {
  from: string;
  to: string;
  summary: AnalyticsRatesDto & { employees: number; blocked_attempts: number };
  /** One row per month from `from` to `to` (empty months included), oldest first. */
  monthly: (AnalyticsRatesDto & { month: string; blocked_attempts: number })[];
  /** People without a department come as department_id null, department "No department". */
  departments: (AnalyticsRatesDto & { department_id: Id | null; department: string; employees: number })[];
  /** Largest first. */
  blocked_by_reason: { reason: string; count: number }[];
}
