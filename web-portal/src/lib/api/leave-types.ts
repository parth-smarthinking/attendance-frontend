/**
 * Leave type payloads (Phase 2, BRD 9.3 /leave-types). Used by Leave types, and by the leave
 * request / balance screens through the nested `leave_type`. Admin and Super Admin.
 */

import type { Id, ListQuery } from "./common";

/* ---------- GET /leave-types (paged) ---------- */

export interface LeaveTypeListQuery extends ListQuery {
  is_active?: boolean;
}

export interface LeaveTypeDto {
  id: Id;
  /** Short code shown on requests, e.g. "L". 1-10 letters, digits, _ or -. Unique per company. */
  code: string;
  name: string;
  is_paid: boolean;
  /** Days given for the year (credited on the first balance of the year), up to 1 decimal. */
  yearly_quota: number;
  /** Most unused days that move into next year's opening balance (0 = none). */
  carry_forward_max: number;
  /** Employees may apply for half a day. */
  allow_half_day: boolean;
  /** null = no document needed, 0 = always, N = needed when the leave is longer than N days. */
  requires_attachment_after_days: number | null;
  is_active: boolean;
}

/* ---------- POST /leave-types  ·  PATCH /leave-types/:id  (response { data }) ---------- */

export type CreateLeaveTypeRequest = Omit<LeaveTypeDto, "id">;
export type UpdateLeaveTypeRequest = Partial<CreateLeaveTypeRequest>;
export type LeaveTypeResponse = LeaveTypeDto;
