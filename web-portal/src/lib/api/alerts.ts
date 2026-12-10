/** Alert payloads (BRD 9.3, Phase 2 ALT-01..03), as the backend sends them. Used by the Alerts page and the top-bar bell. */

import type { DateRangeQuery, Id, IsoDateTime, ListQuery } from "./common";
import type { AlertSeverity, AlertStatus, AlertType } from "@/lib/types";

/* ---------- GET /alerts ---------- */

/** Server filters (newest first). Severity, site and several types at once are filtered in the portal. */
export interface AlertListQuery extends ListQuery, DateRangeQuery {
  status?: AlertStatus;
  alert_type?: AlertType;
  user_id?: Id;
}

export interface AlertDto {
  id: Id;
  alert_type: AlertType;
  severity: AlertSeverity;
  status: AlertStatus;
  user_id: Id;
  site_id: Id | null;
  user: { id: Id; full_name: string; employee_code: string };
  site: { id: Id; name: string } | null;
  message: string;
  /** Related ids, e.g. attendance_day_id, device_id, outside_since, count. */
  data: Record<string, unknown> | null;
  acknowledged_by: Id | null;
  acknowledged_by_user: { id: Id; full_name: string } | null;
  acknowledged_at: IsoDateTime | null;
  closed_at: IsoDateTime | null;
  /** Latest remark: set on acknowledge, replaced on close. */
  remark: string | null;
  created_at: IsoDateTime;
}

/* ---------- POST /alerts/:id/acknowledge | /alerts/:id/close ---------- */

/** ALT-03: both need a remark (1–255 characters). An OPEN alert can be closed directly. */
export interface AlertActionRequest {
  remark: string;
}

export type AlertActionResponse = AlertDto;
