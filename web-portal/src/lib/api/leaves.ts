/**
 * Leave request payloads (Phase 2). Used by W18 Leave requests.
 * Not in the BRD yet: the shapes are a proposal for the backend team to confirm.
 */

import type { HalfDaySession, LeaveRequestStatus } from "@/lib/types";

import type { Id, IsoDate, IsoDateTime, ListQuery, UserRef } from "./common";

/* ---------- GET /leave-requests ---------- */

export interface LeaveRequestListQuery extends ListQuery {
  status?: LeaveRequestStatus;
  leave_type_id?: Id;
  department_id?: Id;
  user_id?: Id;
  /** Requests whose leave overlaps this range. */
  from?: IsoDate;
  to?: IsoDate;
}

export interface LeaveTypeRef {
  id: Id;
  code: string;
  name: string;
  is_paid: boolean;
}

export interface LeaveRequestDto {
  id: Id;
  user: UserRef;
  department: { id: Id; name: string } | null;
  leave_type: LeaveTypeRef;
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
