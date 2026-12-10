/**
 * Regularization payloads (Phase 2, BRD 9.2 request_status). Used by W21 Regularizations:
 * an employee asks to fix a day's check-in / check-out, and an approver accepts or rejects it.
 * Not in the BRD yet: the shapes are a proposal for the backend team to confirm.
 */

import type { RegularizationType, RequestStatus } from "@/lib/types";

import type { Id, IsoDate, IsoDateTime, ListQuery, TimeOfDay, UserRef } from "./common";

/* ---------- GET /regularizations ---------- */

export interface RegularizationListQuery extends ListQuery {
  status?: RequestStatus;
  type?: RegularizationType;
  site_id?: Id;
  user_id?: Id;
  /** Attendance date range. */
  from?: IsoDate;
  to?: IsoDate;
}

export interface RegularizationDto {
  id: Id;
  user: UserRef;
  department: { id: Id; name: string } | null;
  site: { id: Id; name: string } | null;
  requested_at: IsoDateTime;
  /** The attendance day to fix. */
  date: IsoDate;
  type: RegularizationType;
  /** Times the employee asks for (IST, HH:mm). null = not part of the request. */
  requested_in: TimeOfDay | null;
  requested_out: TimeOfDay | null;
  /** What attendance has today for that day (IST, HH:mm), so the approver can compare. */
  recorded_in: TimeOfDay | null;
  recorded_out: TimeOfDay | null;
  reason: string;
  status: RequestStatus;
  /** The manager the request waits on, or whoever decided it. */
  approver: { id: Id; full_name: string } | null;
  decided_at: IsoDateTime | null;
  remark: string | null;
}

/* ---------- POST /regularizations/:id/approve | reject ---------- */

/** Remark optional on approve, required (3-255 characters) on reject. Approving updates the attendance day. */
export interface RegularizationDecisionRequest {
  remark?: string | null;
}
export type RegularizationDecisionResponse = RegularizationDto;
