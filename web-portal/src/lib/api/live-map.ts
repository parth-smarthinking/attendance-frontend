/** Live map payloads (BRD 9.3, Phase 2 MAP-01), as the backend sends them. Used by the Live map page. */

import type { AttendanceStatus, Id, IsoDateTime } from "./common";
import type { SiteDto } from "./sites";

/* ---------- GET /live-map?site_id=&department_id= ---------- */

export interface LiveMapQuery {
  site_id?: Id;
  department_id?: Id;
}

/** Latest known position of one checked-in user, from the last ping or punch. */
export interface LiveMapUserDto {
  user: { id: Id; full_name: string; employee_code: string };
  attendance_day_id: Id;
  status: AttendanceStatus;
  /** Site the user checked in at. */
  site_id: Id | null;
  /** Last ping or punch received, even one without a usable position. */
  last_seen_at: IsoDateTime;
  /** When the shown position was captured; null when there is none. */
  position_at: IsoDateTime | null;
  /** No position, or the position is older than 30 minutes. */
  stale: boolean;
  /** From the latest ping; null when only the punch is known. */
  location_enabled: boolean | null;
  battery_pct: number | null;
  /** Site whose fence contains the position. */
  inside_site_id: Id | null;
  /** Inside the check-in site; null when there is no position. */
  inside: boolean | null;
  latitude: number | null;
  longitude: number | null;
  accuracy_m: number | null;
}

/** `sites` holds every site the users refer to, with its fence. */
export interface LiveMapResponse {
  users: LiveMapUserDto[];
  sites: SiteDto[];
}
