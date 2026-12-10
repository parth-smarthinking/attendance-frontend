/**
 * Regularization payloads (Phase 2, BRD 9.3 /regularizations). An employee asks to fix a day's
 * check-in / check-out; an approver accepts (the server adds REGULARIZATION punches) or rejects.
 * Nested people come straight from the database query, so their keys are camelCase.
 */

import type { RegularizationType, RequestStatus } from "@/lib/types";

import type { DateRangeQuery, Id, IsoDate, IsoDateTime, ListQuery } from "./common";
import type { PersonDto } from "./leaves";

/* ---------- GET /regularizations (paged) ---------- */

export interface RegularizationListQuery extends ListQuery, DateRangeQuery {
  status?: RequestStatus;
  user_id?: Id;
}

export interface RegularizationDto {
  id: Id;
  user: PersonDto;
  /** The attendance day to fix. */
  attendance_date: IsoDate;
  /** The day record, when one exists (open it with GET /attendance/:id for the recorded times). */
  attendance_day_id: Id | null;
  reg_type: RegularizationType;
  /** Times the employee asks for. null = not part of the request. */
  requested_check_in: IsoDateTime | null;
  requested_check_out: IsoDateTime | null;
  site: { id: Id; name: string } | null;
  reason: string;
  status: RequestStatus;
  /** Whoever decided it (null while pending). */
  approver: PersonDto | null;
  approver_remark: string | null;
  decided_at: IsoDateTime | null;
  created_at: IsoDateTime;
}

/* ---------- POST /regularizations/:id/approve | reject  (response { data }) ---------- */

/** Remark optional on approve, required (1-255 characters) on reject. */
export interface RegularizationDecisionRequest {
  remark?: string;
}
export type RegularizationDecisionResponse = RegularizationDto;
