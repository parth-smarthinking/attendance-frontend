/** Alert payloads (BRD 9.3, Phase 2 ALT-01..03). Used by the Alerts page and the top-bar bell. */

import type { DateRangeQuery, Id, IsoDateTime, LatLngDto, ListQuery, SiteRef, UserRef } from "./common";
import type { AlertSeverity, AlertStatus, AlertType } from "@/lib/types";

/* ---------- GET /alerts ---------- */

export interface AlertListQuery extends ListQuery, DateRangeQuery {
  status?: AlertStatus;
  alert_type?: AlertType;
  user_id?: Id;
  /** assumed: not in the BRD filter list, but the page filters by them. */
  severity?: AlertSeverity;
  site_id?: Id;
}

export interface AlertDto {
  id: Id;
  alert_type: AlertType;
  severity: AlertSeverity;
  user: UserRef;
  site: SiteRef | null;
  message: string;
  /** Related ids and coordinates. `lat`/`lng` are present when a position was captured. */
  data: Record<string, unknown> & Partial<LatLngDto>;
  status: AlertStatus;
  created_at: IsoDateTime;
  acknowledged_by: UserRef | null;
  acknowledged_at: IsoDateTime | null;
  remark: string | null;
  /** assumed: the BRD alerts table has no close columns. */
  closed_by?: UserRef | null;
  closed_at?: IsoDateTime | null;
  close_remark?: string | null;
}

/* ---------- POST /alerts/:id/acknowledge | /alerts/:id/close ---------- */

/** ALT-03: acknowledge and close both carry a remark. */
export interface AlertActionRequest {
  remark: string;
}

export type AlertActionResponse = AlertDto;
