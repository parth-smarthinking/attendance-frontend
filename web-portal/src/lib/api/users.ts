/** User payloads (BRD 7.4). Used by W7 Users, W8 Add/Edit user, W9 User detail, W10 Import. */

import type {
  DepartmentRef,
  DeviceStatus,
  Id,
  IsoDate,
  IsoDateTime,
  ListQuery,
  Role,
  ShiftRef,
  SiteRef,
  UserRef,
} from "./common";
import type { UserStatus } from "@/lib/types";
import type { DeviceDto } from "./devices";

/* ---------- GET /users ---------- */

export interface UserListQuery extends ListQuery {
  status?: UserStatus;
  role?: Role;
  department_id?: Id;
  site_id?: Id;
  manager_id?: Id;
  /** Also searches name, code and phone via `search`. */
  device_status?: DeviceStatus;
}

export interface UserDto {
  id: Id;
  employee_code: string;
  full_name: string;
  phone: string;
  email: string | null;
  role: Role;
  status: UserStatus;
  department: DepartmentRef | null;
  manager: UserRef | null;
  designation: string | null;
  date_of_joining: IsoDate | null;
  photo_url: string | null;
  is_attendance_tracked: boolean;
  last_login_at: IsoDateTime | null;
  sites: (SiteRef & { is_primary: boolean })[];
  shift: (ShiftRef & { effective_from: IsoDate }) | null;
  /** Current device (approved, else latest). */
  device: { id: Id; status: DeviceStatus; model: string | null; platform: "ANDROID" | "IOS" } | null;
  created_at: IsoDateTime;
  updated_at: IsoDateTime;
}

/* ---------- GET /users/:id ---------- */

export interface UserShiftAssignmentDto {
  id: Id;
  shift: ShiftRef;
  effective_from: IsoDate;
  effective_to: IsoDate | null;
  week_off_override: number[] | null;
}

export interface UserDetailDto extends UserDto {
  shift_history: UserShiftAssignmentDto[];
  devices: DeviceDto[];
}

/* ---------- POST /users  (Admin) ---------- */

export interface CreateUserRequest {
  employee_code: string;
  full_name: string;
  /** E.164, e.g. +919876543210 */
  phone: string;
  /** Required for SUPER_ADMIN, ADMIN and MANAGER. */
  email: string | null;
  role: Role;
  department_id: Id | null;
  manager_id: Id | null;
  designation: string | null;
  date_of_joining: IsoDate | null;
  site_ids: Id[];
  primary_site_id: Id;
  shift_id: Id;
  shift_effective_from: IsoDate;
  is_attendance_tracked: boolean;
}
export type CreateUserResponse = UserDetailDto;

/* ---------- PATCH /users/:id  (Admin) ---------- */

/** Sites and shift have their own endpoints, so they are not part of PATCH. */
export type UpdateUserRequest = Partial<
  Omit<CreateUserRequest, "site_ids" | "primary_site_id" | "shift_id" | "shift_effective_from">
>;
export type UpdateUserResponse = UserDetailDto;

/* ---------- POST /users/:id/deactivate, /users/:id/activate ---------- */

export interface UserStatusChangeRequest {
  reason?: string | null;
}
export type UserStatusChangeResponse = UserDto;

/* ---------- PUT /users/:id/sites ---------- */

export interface ReplaceUserSitesRequest {
  site_ids: Id[];
  primary_site_id: Id;
}

/* ---------- POST /users/:id/shifts ---------- */

export interface AssignUserShiftRequest {
  shift_id: Id;
  effective_from: IsoDate;
}
export type AssignUserShiftResponse = UserShiftAssignmentDto;

/* ---------- POST /users/:id/photo  (multipart/form-data) ---------- */

/** FormData field names for the photo upload. */
export interface UserPhotoForm {
  /** jpeg or png */
  photo: Blob;
}
export interface UserPhotoResponse {
  photo_url: string;
}

/* ---------- POST /users/import  (multipart/form-data) ---------- */

export interface UserImportForm {
  /** CSV with the template columns below. */
  file: Blob;
}

/** CSV columns, in order (BRD 7.4). site_codes are pipe separated. */
export const USER_IMPORT_COLUMNS = [
  "employee_code",
  "full_name",
  "phone",
  "email",
  "role",
  "department_code",
  "manager_employee_code",
  "designation",
  "date_of_joining",
  "site_codes",
  "shift_name",
] as const;

export interface UserImportError {
  /** 1-based CSV row, header excluded */
  row: number;
  field: string;
  message: string;
}

export interface UserImportResponse {
  created: number;
  updated: number;
  errors: UserImportError[];
}

/* GET /users/import/template returns the CSV file itself (text/csv). */

/* ---------- GET /sites/:id/users ---------- */

export interface SiteUserDto extends UserRef {
  designation: string | null;
  department: DepartmentRef | null;
  role: Role;
  status: UserStatus;
  is_primary: boolean;
}
