/**
 * Leave type payloads (Phase 2). Used by W20 Leave types.
 * Not in the BRD yet: the shapes are a proposal for the backend team to confirm.
 */

import type { AttachmentRule } from "@/lib/types";

import type { Id, ListQuery } from "./common";

/* ---------- GET /leave-types ---------- */

export interface LeaveTypeListQuery extends ListQuery {
  is_active?: boolean;
}

export interface LeaveTypeDto {
  id: Id;
  /** Short code shown on requests, e.g. "L". Unique. */
  code: string;
  name: string;
  is_paid: boolean;
  /** Days given over a full year. */
  yearly_quota: number;
  /** Most unused days that move into next year's opening balance (0 = none). */
  carry_forward_max: number;
  /** Employees may apply for half a day. */
  allow_half_day: boolean;
  attachment_rule: AttachmentRule;
  /** Only for REQUIRED_ABOVE_DAYS: a document is needed when the leave is longer than this. */
  attachment_after_days: number | null;
  is_active: boolean;
}

/* ---------- POST /leave-types  ·  PATCH /leave-types/:id  (Admin) ---------- */

export type CreateLeaveTypeRequest = Omit<LeaveTypeDto, "id">;
export type UpdateLeaveTypeRequest = Partial<CreateLeaveTypeRequest>;
export type LeaveTypeResponse = LeaveTypeDto;
