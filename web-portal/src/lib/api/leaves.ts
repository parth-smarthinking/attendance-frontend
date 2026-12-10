/**
 * Leave payloads (Phase 2, BRD 9.3). Used by Leave requests and Leave balances.
 *
 * Balances are kept per employee, leave type and year. The yearly quota is credited in full on the
 * first balance of the year (no monthly credit), and adjustments are whole or half days.
 *
 * Nested people (`user`, `approver`) come straight from the database query, so their keys are
 * camelCase (fullName, employeeCode), unlike the rest of the payload.
 */

import type { HalfDaySession, LeaveRequestStatus } from "@/lib/types";

import type { DateRangeQuery, Id, IsoDate, IsoDateTime, ListQuery } from "./common";
import type { LeaveTypeDto } from "./leave-types";

/** A person as the leave and regularization endpoints send it. */
export interface PersonDto {
  id: Id;
  fullName: string;
  employeeCode: string;
  department: { id?: Id; name: string } | null;
}

/* ---------- GET /leave-requests (paged) ---------- */

export interface LeaveRequestListQuery extends ListQuery, DateRangeQuery {
  status?: LeaveRequestStatus;
  user_id?: Id;
  leave_type_id?: Id;
}

export interface LeaveRequestDto {
  id: Id;
  user: PersonDto;
  leave_type: LeaveTypeDto;
  from_date: IsoDate;
  to_date: IsoDate;
  is_half_day: boolean;
  half_day_part: HalfDaySession | null;
  /** Working days charged, after week-offs and holidays (0.5 for a half day). */
  days: number;
  reason: string;
  /** Private storage key of the attached image ("leave-attachments/…"); open it with GET /files/signed-url. */
  attachment_key: string | null;
  status: LeaveRequestStatus;
  /** Whoever decided it (null while pending). */
  approver: PersonDto | null;
  approver_remark: string | null;
  decided_at: IsoDateTime | null;
  created_at: IsoDateTime;
}

/* ---------- POST /leave-requests/:id/approve | reject  (response { data }) ---------- */

/** Remark optional on approve, required (1-255 characters) on reject. */
export interface LeaveDecisionRequest {
  remark?: string;
}
export type LeaveDecisionResponse = LeaveRequestDto;

/* ---------- GET /leave-balances?year=&leave_type_id= (paged) ---------- */

export interface LeaveBalanceListQuery extends ListQuery {
  /** Defaults to the current business year. */
  year?: number;
  user_id?: Id;
  leave_type_id?: Id;
}

/** One employee's leave of one type for a year. balance = opening + credited - used + adjusted. */
export interface LeaveBalanceDto {
  id: Id;
  user: PersonDto;
  leave_type: LeaveTypeDto;
  year: number;
  /** Carried forward from last year, up to the type's carry_forward_max. */
  opening: number;
  /** The yearly quota, credited when the year's balance is created. */
  credited: number;
  /** Approved leave taken this year. */
  used: number;
  /** Net manual adjustments (+ / -). */
  adjusted: number;
  balance: number;
}

/* ---------- POST /leave-balances/adjust  (Admin, response { data }) ---------- */

export interface LeaveBalanceAdjustRequest {
  user_id: Id;
  leave_type_id: Id;
  year: number;
  /** Signed, non-zero, in whole or half days. The balance can't go below zero. */
  days: number;
  /** Required, 1-255 characters. Saved in the audit log. */
  reason: string;
}
export interface LeaveBalanceAdjustResponse {
  id: Id;
  balance: number;
}

/*
 * Adjustment history: no dedicated endpoint. Each adjustment is an audit entry
 * (GET /audit-logs?entity_type=leave_balance&entity_id=<balance id>, action ADJUST) whose
 * before / after rows carry `adjusted`; the change is after.adjusted - before.adjusted.
 */
