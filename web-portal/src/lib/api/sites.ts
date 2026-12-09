/** Site payloads (BRD 7.5). Used by W12 Sites, W13 Add/Edit site. */

import type { GeofenceType, Id, LatLngDto, ListQuery, TimeOfDay } from "./common";
import type { SiteStatus } from "@/lib/types";

/* ---------- GET /sites ---------- */

export interface SiteListQuery extends ListQuery {
  status?: SiteStatus;
}

/** Geofence only: what the map needs. */
export interface SiteGeofenceDto {
  id: Id;
  name: string;
  geofence_type: GeofenceType;
  /** CIRCLE: centre. POLYGON: centroid. */
  center: LatLngDto;
  radius_m: number | null;
  polygon: LatLngDto[] | null;
}

export interface SiteDto extends SiteGeofenceDto {
  code: string;
  address: string | null;
  /** null = use the global setting max_accuracy_m */
  max_accuracy_m: number | null;
  allowed_from: TimeOfDay | null;
  allowed_to: TimeOfDay | null;
  timezone: string;
  status: SiteStatus;
  assigned_users: number;
}

/* ---------- POST /sites ---------- */

/**
 * CIRCLE needs center + radius_m (20-2000). POLYGON needs polygon (3-50 points, not
 * self-intersecting); the server computes the centroid, so center may be omitted.
 */
export interface CreateSiteRequest {
  code: string;
  name: string;
  address: string | null;
  geofence_type: GeofenceType;
  center?: LatLngDto;
  radius_m?: number | null;
  polygon?: LatLngDto[] | null;
  max_accuracy_m: number | null;
  allowed_from: TimeOfDay | null;
  allowed_to: TimeOfDay | null;
  timezone?: string;
  status?: SiteStatus;
}
export type CreateSiteResponse = SiteDto;

/* ---------- PATCH /sites/:id ---------- */

export type UpdateSiteRequest = Partial<CreateSiteRequest>;
export type UpdateSiteResponse = SiteDto;

/* DELETE /sites/:id: soft delete, 204. Fails with CONFLICT while users are assigned. */

/* ---------- GET /sites/:id/users ---------- */

export interface SiteUserDto {
  id: Id;
  employee_code: string;
  full_name: string;
  phone: string;
  status: "ACTIVE" | "INACTIVE";
  role: "SUPER_ADMIN" | "ADMIN" | "MANAGER" | "EMPLOYEE";
  is_primary: boolean;
}

/* ---------- GET /sites/:id/test-point?lat=&lng=&accuracy_m= ---------- */

export interface SiteTestPointResponse {
  inside: boolean;
  inside_with_accuracy?: boolean;
  distance_from_center_m?: number | null;
  distance_outside_m?: number | null;
  /** e.g. "Site is not active" */
  note?: string;
  distance_m?: null;
}
