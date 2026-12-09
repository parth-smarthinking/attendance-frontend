/** Overtime payloads (BRD 9.3, Phase 2 OT-01). Used by the Overtime requests page. */

import type { DateRangeQuery, DepartmentRef, Id, IsoDate, IsoDateTime, ListQuery, ShiftRef, UserRef } from "./common";
import type { RequestStatus } from "@/lib/types";

/* ---------- GET /overtime-requests ---------- */

/** Filters are assumed (the BRD lists none for this endpoint); they mirror the other Phase 2 lists. */
export interface OvertimeListQuery extends ListQuery, DateRangeQuery {
  status?: RequestStatus;
  user_id?: Id;
  department_id?: Id;
  shift_id?: Id;
}

export interface OvertimeRequestDto {
  id: Id;
  attendance_day_id: Id;
  attendance_date: IsoDate;
  user: UserRef;
  department: DepartmentRef | null;
  shift: ShiftRef | null;
  worked_minutes: number;
  overtime_minutes: number;
  status: RequestStatus;
  approver: UserRef | null;
  /** assumed: the BRD table has no remark column, but approve/reject take one. */
  approver_remark: string | null;
  created_at: IsoDateTime;
  decided_at: IsoDateTime | null;
}

/* ---------- POST /overtime-requests/:id/approve | /reject ---------- */

/** Remark is optional on approve and required on reject (same rule as leave, BRD 9.3). */
export interface OvertimeApproveRequest {
  remark?: string | null;
}

export interface OvertimeRejectRequest {
  remark: string;
}

export type OvertimeDecisionResponse = OvertimeRequestDto;
