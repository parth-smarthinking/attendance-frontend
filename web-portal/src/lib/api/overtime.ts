/** Overtime payloads (BRD 9.3, Phase 2 OT-01), as the backend sends them. Used by the Overtime requests page. */

import type { DateRangeQuery, Id, IsoDate, IsoDateTime, ListQuery } from "./common";
import type { RequestStatus } from "@/lib/types";

/* ---------- GET /overtime-requests ---------- */

/** Server filters. `search` matches name or employee code; sort keys: date, overtime_minutes, status. */
export interface OvertimeListQuery extends ListQuery, DateRangeQuery {
  status?: RequestStatus;
  user_id?: Id;
}

/**
 * The backend sends `user` and `approver` with camelCase keys (straight from the database),
 * unlike other endpoints. Both spellings are typed so the mapper works if that is ever fixed.
 */
export interface OvertimePersonDto {
  id: Id;
  fullName?: string;
  full_name?: string;
  employeeCode?: string;
  employee_code?: string;
}

export interface OvertimeRequestDto {
  id: Id;
  user: OvertimePersonDto;
  attendance_day_id: Id;
  attendance_date: IsoDate;
  /** Only the shift name is sent. */
  shift: { name: string } | null;
  worked_minutes: number;
  overtime_minutes: number;
  /** Minutes counted on the attendance day (set when approved, 0 when rejected). */
  approved_overtime_minutes: number | null;
  status: RequestStatus;
  approver: OvertimePersonDto | null;
  approver_remark: string | null;
  decided_at: IsoDateTime | null;
  created_at: IsoDateTime;
}

/* ---------- POST /overtime-requests/:id/approve | /reject ---------- */

/** The remark (1–255 characters) is optional for the server; the portal asks for one on reject. */
export interface OvertimeDecisionRequest {
  remark?: string;
}

export type OvertimeApproveRequest = OvertimeDecisionRequest;
export type OvertimeRejectRequest = OvertimeDecisionRequest;

export type OvertimeDecisionResponse = OvertimeRequestDto;
