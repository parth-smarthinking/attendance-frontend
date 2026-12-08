/** Audit log payloads (BRD 7.8, table 6.15). Used by the Audit log page and W4 "Audit entries for this day". */

import type { DateRangeQuery, Id, IsoDateTime, ListQuery, Role, UserRef } from "./common";

export type AuditAction =
  | "CREATE"
  | "UPDATE"
  | "DELETE"
  | "LOGIN"
  | "LOGIN_FAILED"
  | "LOGOUT"
  | "APPROVE_DEVICE"
  | "REJECT_DEVICE"
  | "REVOKE_DEVICE"
  | "EDIT_ATTENDANCE"
  | "REVIEW_PUNCH"
  | "DEACTIVATE_USER"
  | "ACTIVATE_USER"
  | "IMPORT_USERS"
  | "UPDATE_SETTINGS"
  | "EXPORT_REPORT"
  // the column is varchar(40): keep unknown actions displayable
  | (string & {});

export type AuditEntityType =
  | "user"
  | "device"
  | "site"
  | "shift"
  | "holiday"
  | "department"
  | "attendance_day"
  | "punch"
  | "setting"
  | "report_export"
  | (string & {});

/* ---------- GET /audit-logs ---------- */

export interface AuditLogListQuery extends ListQuery, DateRangeQuery {
  actor_id?: Id;
  entity_type?: AuditEntityType;
  entity_id?: string;
  action?: AuditAction;
}

export interface AuditLogDto {
  id: number;
  created_at: IsoDateTime;
  /** null for system jobs (auto check-out, retention) */
  actor: UserRef | null;
  actor_role: Role | null;
  action: AuditAction;
  entity_type: AuditEntityType;
  entity_id: string | null;
  /** Human label of the entity, e.g. "Meera Shah · 2026-12-07". Assumed; else build it client side. */
  entity_label?: string | null;
  before_data: Record<string, unknown> | null;
  after_data: Record<string, unknown> | null;
  reason: string | null;
  ip_address: string | null;
  user_agent: string | null;
}
