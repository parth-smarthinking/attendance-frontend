/** Device payloads (BRD 7.4, DEV rules). Used by W11 Devices and the devices card on W9. */

import type { DeviceStatus, Id, IsoDateTime, ListQuery, Platform, RemarkRequest, UserRef } from "./common";

/* ---------- GET /devices ---------- */

export interface DeviceListQuery extends ListQuery {
  status?: DeviceStatus;
  platform?: Platform;
  user_id?: Id;
}

export interface DeviceDto {
  id: Id;
  user: UserRef;
  device_uid: string;
  platform: Platform;
  model: string | null;
  os_version: string | null;
  app_version: string | null;
  is_rooted: boolean;
  is_emulator: boolean;
  status: DeviceStatus;
  remark: string | null;
  approved_by: { id: Id; full_name: string } | null;
  approved_at: IsoDateTime | null;
  last_seen_at: IsoDateTime | null;
  /** When the device first asked to be registered. */
  requested_at: IsoDateTime;
  /** List only: the user's other, currently approved device (approving this one revokes it). */
  current_approved_device?: { id: Id; model: string | null; platform: Platform } | null;
}

/* ---------- POST /devices/:id/approve | reject | revoke  (Admin) ---------- */

/** Approving revokes the user's previously approved device. */
export type DeviceApproveRequest = RemarkRequest;
export type DeviceRejectRequest = RemarkRequest;
export type DeviceRevokeRequest = RemarkRequest;
export type DeviceActionResponse = DeviceDto;
