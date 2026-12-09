/**
 * Leave payloads (Phase 2). Used by W18 Leave requests and W19 Leave balances.
 * One kind of leave: every employee gets 15 days a year, credited 1.25 per month.
 * Not in the BRD yet: the shapes are a proposal for the backend team to confirm.
 */

import type { HalfDaySession, LeaveRequestStatus } from "@/lib/types";

import type { Id, IsoDate, IsoDateTime, IsoMonth, ListQuery, UserRef } from "./common";

/* ---------- GET /leave-requests ---------- */

export interface LeaveRequestListQuery extends ListQuery {
  status?: LeaveRequestStatus;
  department_id?: Id;
  user_id?: Id;
  /** Requests whose leave overlaps this range. */
  from?: IsoDate;
  to?: IsoDate;
}

export interface LeaveRequestDto {
  id: Id;
  user: UserRef;
  department: { id: Id; name: string } | null;
  applied_at: IsoDateTime;
  from_date: IsoDate;
  to_date: IsoDate;
  /** Working days charged, after week-offs and holidays (0.5 for a half day). */
  days: number;
  /** Only when from_date = to_date. */
  half_day: HalfDaySession | null;
  reason: string;
  attachment: { key: string; file_name: string; size_bytes: number; mime_type: string } | null;
  status: LeaveRequestStatus;
  /** The manager the request waits on, or whoever decided it. */
  approver: { id: Id; full_name: string } | null;
  decided_at: IsoDateTime | null;
  remark: string | null;
}

/* ---------- POST /leave-requests/:id/approve | reject ---------- */

/** Remark optional on approve, required (3-255 characters) on reject. */
export interface LeaveDecisionRequest {
  remark?: string | null;
}
export type LeaveDecisionResponse = LeaveRequestDto;

/* ---------- GET /leave-balances?year=2026  (W19 Leave balances) ---------- */

export interface LeaveBalanceListQuery extends ListQuery {
  /** Leave year, defaults to the current one. */
  year?: number;
  department_id?: Id;
  user_id?: Id;
}

/** One employee's leave for the year. balance = opening + credited - used + adjusted. */
export interface LeaveBalanceDto {
  user: UserRef;
  department: { id: Id; name: string } | null;
  year: number;
  /** Carried forward from last year (0 under the current policy). */
  opening: number;
  /** Credited so far this year: 1.25 per month, 15 by December. */
  credited: number;
  /** The latest monthly credit (Remark column), null before the first credit of the year. */
  last_credit: { month: IsoMonth; days: number } | null;
  /** Approved leave taken this year. */
  used: number;
  /** Net manual adjustments (+ / -). */
  adjusted: number;
  /** Net manual adjustments made in the month of last_credit (Remark column). */
  adjusted_this_month: number;
  balance: number;
}

/* ---------- POST /leave-balances/adjust  (Admin) ---------- */

export interface LeaveBalanceAdjustRequest {
  user_id: Id;
  year: number;
  /** Signed, in steps of 0.25: +1.25 adds one month of leave, -1 deducts one day. */
  days: number;
  /** Required, 3-255 characters. Saved in the audit log. */
  reason: string;
}
export type LeaveBalanceAdjustResponse = LeaveBalanceDto;

/* ---------- GET /leave-balances/adjustments?user_id=&year= ---------- */

export interface LeaveAdjustmentDto {
  id: Id;
  user_id: Id;
  year: number;
  days: number;
  reason: string;
  adjusted_by: { id: Id; full_name: string } | null;
  created_at: IsoDateTime;
}
