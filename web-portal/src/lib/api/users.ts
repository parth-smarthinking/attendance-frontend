/** User payloads (BRD 7.4). Used by W7 Users, W8 Add/Edit user, W9 User detail, W10 Import. */

import type {
  DepartmentRef,
  DeviceStatus,
  Id,
  IsoDate,
  IsoDateTime,
  ListQuery,
  Role,
  SiteRef,
  UserRef,
} from "./common";
import type { AttendanceStatus, Platform, UserStatus } from "@/lib/types";

/* ---------- GET /users ---------- */

export interface UserListQuery extends ListQuery {
  status?: UserStatus;
  role?: Role;
  department_id?: Id;
  site_id?: Id;
  /** The admin people work under. */
  manager_id?: Id;
  group_id?: Id;
  is_attendance_tracked?: boolean;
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
  /** The admin this person works under (their admin sees and tracks them). */
  manager: UserRef | null;
  /** One of their admin's groups. */
  group: { id: Id; name: string } | null;
  designation: string | null;
  date_of_joining: IsoDate | null;
  /** Storage key; show it through GET /files/signed-url. */
  profile_photo_key: string | null;
  is_attendance_tracked: boolean;
  mfa_enabled: boolean;
  last_login_at: IsoDateTime | null;
  sites: (SiteRef & { is_primary: boolean })[];
  /** Today's shift assignment. Left out when the user has none. */
  shift?: {
    id: Id;
    name: string;
    start: string;
    end: string;
    effective_from: IsoDate;
    week_off_override: number[] | null;
  } | null;
  /** Current device (approved, else latest). */
  device: { id: Id; status: DeviceStatus; model: string | null; platform: Platform; last_seen_at: IsoDateTime | null } | null;
}

/* ---------- GET /users/:id ---------- */

export interface UserShiftAssignmentDto {
  id: Id;
  shift_id: Id;
  shift_name: string;
  effective_from: IsoDate;
  effective_to: IsoDate | null;
  week_off_override: number[] | null;
}

export interface UserDeviceHistoryDto {
  id: Id;
  device_uid: string;
  platform: Platform;
  model: string | null;
  os_version: string | null;
  app_version: string | null;
  status: DeviceStatus;
  is_rooted: boolean;
  is_emulator: boolean;
  approved_at: IsoDateTime | null;
  remark: string | null;
  last_seen_at: IsoDateTime | null;
  created_at: IsoDateTime;
}

export interface UserRecentDayDto {
  id: Id;
  attendance_date: IsoDate;
  check_in_at: IsoDateTime | null;
  check_out_at: IsoDateTime | null;
  worked_minutes: number | null;
  status: AttendanceStatus;
}

export interface UserDetailDto extends UserDto {
  /** Last 30 days. */
  recent_attendance: UserRecentDayDto[];
  shift_history: UserShiftAssignmentDto[];
  device_history: UserDeviceHistoryDto[];
}

/* ---------- POST /users  (Admin) ---------- */

export interface CreateUserRequest {
  employee_code: string;
  full_name: string;
  /** E.164, e.g. +919876543210 */
  phone: string;
  /** Required for SUPER_ADMIN and ADMIN. */
  email?: string | null;
  role?: Role;
  department_id?: Id | null;
  /** Super Admin only: the admin an employee works under. An Admin's new employees are always their own. */
  manager_id?: Id | null;
  group_id?: Id | null;
  designation?: string | null;
  date_of_joining?: IsoDate | null;
  site_ids?: Id[];
  primary_site_id?: Id;
  shift_id?: Id;
  shift_effective_from?: IsoDate;
  week_off_override?: number[];
  is_attendance_tracked?: boolean;
  /** Web roles only: 10-72 characters. */
  password?: string;
  mfa_enabled?: boolean;
}
export type CreateUserResponse = UserDetailDto;

/* ---------- PATCH /users/:id  (Admin) ---------- */

/** Sites and shift have their own endpoints, so they are not part of PATCH. */
export type UpdateUserRequest = Partial<
  Omit<CreateUserRequest, "site_ids" | "primary_site_id" | "shift_id" | "shift_effective_from" | "week_off_override">
>;
export type UpdateUserResponse = UserDetailDto;

/* ---------- POST /users/:id/deactivate, /users/:id/activate  (no body) ---------- */

export type UserStatusChangeResponse = UserDetailDto;

/* ---------- PUT /users/:id/sites ---------- */

export interface ReplaceUserSitesRequest {
  site_ids: Id[];
  primary_site_id?: Id;
}

/* ---------- POST /users/:id/shifts ---------- */

export interface AssignUserShiftRequest {
  shift_id: Id;
  effective_from: IsoDate;
  /** null = the shift's own week offs. */
  week_off_override?: number[] | null;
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
  /** Spreadsheet row: the header is row 1, so the first data row is 2. */
  row: number;
  field: string;
  message: string;
}

export interface UserImportRowResult {
  row: number;
  employee_code: string;
  result: "Created" | "Updated" | "Error";
  message: string | null;
  /** True when the employee code already exists, so the row updates that person (set on error rows too). */
  existing?: boolean | null;
}

/** POST /users/import. Each row is saved on its own: good rows go in even when others fail. */
export interface UserImportResponse {
  created: number;
  updated: number;
  errors: UserImportError[];
  results: UserImportRowResult[];
}

/** POST /users/import/validate: a dry run that saves nothing. */
export interface UserImportValidateResponse extends UserImportResponse {
  /** First 20 rows as parsed (lower-case column names). */
  preview: Record<string, string>[];
  total_rows: number;
  validation_only: true;
}

/* GET /users/import/template returns the CSV file itself (text/csv). */
