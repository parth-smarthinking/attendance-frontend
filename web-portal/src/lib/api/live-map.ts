/** Live map payloads (BRD 9.3, Phase 2 MAP-01). Used by the Live map page. */

import type { AttendanceStatus, DepartmentRef, Id, IsoDateTime, LatLngDto, SiteRef, UserRef } from "./common";

/* ---------- GET /live-map?site_id=&department_id= ---------- */

export interface LiveMapQuery {
  site_id?: Id;
  department_id?: Id;
}

/** Latest position + status per checked-in user. Fields marked assumed are not spelled out in the BRD. */
export interface LiveMapEntryDto {
  user: UserRef;
  department: DepartmentRef | null;
  attendance_day_id: Id;
  status: AttendanceStatus;
  /** Site the user checked in at. */
  site: SiteRef;
  /** Site whose fence contains the position; null when outside. */
  inside_site: SiteRef | null;
  /** assumed: distance from the check-in site's centre, in metres. */
  distance_from_site_m: number;
  position: LatLngDto;
  accuracy_m: number | null;
  last_seen_at: IsoDateTime;
  battery_pct: number | null;
  location_enabled: boolean;
  /** assumed: whether the position came from a location ping or the check-in punch. */
  source: "PING" | "PUNCH";
}

export type LiveMapResponse = LiveMapEntryDto[];

/**
 * Real-time updates (BRD 9.3): Socket.IO namespace `/live`, event `ping.received`
 * (max one per user per minute) carrying the same shape as one entry.
 */
export type PingReceivedEvent = LiveMapEntryDto;
