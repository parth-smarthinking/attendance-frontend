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
  /** LIVE: a ping within one interval; NO_SIGNAL: pings stopped (no network, app closed or phone off); LOCATION_OFF. */
  signal: LiveSignal;
  /** The approved trip covering today, if any. */
  travel: LiveTravelDto | null;
}

export type LiveSignal = "LIVE" | "NO_SIGNAL" | "LOCATION_OFF";

export interface LiveTravelDto {
  id: Id;
  purpose: string;
  start_date: string;
  end_date: string;
  destinations: { id: Id; name: string; site_id: Id | null; radius_m: number; lat: number | null; lng: number | null }[];
}

/** `sites` holds every site the users refer to, with its fence. */
export interface LiveMapResponse {
  users: LiveMapUserDto[];
  sites: SiteDto[];
  ping_interval_min: number;
}

/* ---------- GET /live-map/route?user_id=&date= ---------- */

export interface RoutePointDto {
  /** PING, or the punch type (CHECK_IN, CHECK_OUT, BREAK_OUT, BREAK_IN). */
  kind: string;
  at: IsoDateTime;
  latitude: number | null;
  longitude: number | null;
  accuracy_m: number | null;
  location_enabled: boolean | null;
  battery_pct: number | null;
  inside_site_id: Id | null;
  /** Sent well after it was taken: the phone had no network then. */
  delayed: boolean;
}

export interface RouteResponse {
  date: string;
  attendance_day_id: Id | null;
  check_in_at?: IsoDateTime | null;
  check_out_at?: IsoDateTime | null;
  travel: LiveTravelDto | null;
  points: RoutePointDto[];
}
