"use client";

/**
 * Admin portal calls to the attendance backend, one function per endpoint. Each returns the
 * portal's UI types (lib/types.ts) through the mappers, so pages don't deal with snake_case.
 */

import {
  fromAlert,
  fromLiveMapUser,
  fromOvertimeRequest,
  type AlertDto,
  type LiveMapResponse,
  type RouteResponse,
  type OvertimeRequestDto,
  fromAttendanceDay,
  fromAuditLog,
  fromBlockedAttempt,
  fromDepartment,
  fromPunch,
  fromSetting,
  isPortalSetting,
  toAttendanceEditRequest,
  type AttendanceDayDetailDto,
  type AttendanceDayDto,
  type AttendanceEditRequest,
  type AuditLogDto,
  type BlockedAttemptDto,
  type BlockedAttemptListMeta,
  type ListResponse,
  type PunchDto,
  type PunchReviewResponse,
  type SettingDto,
  type UpdateSettingsRequest,
  fromDevice,
  fromHoliday,
  fromUser,
  fromShift,
  fromSite,
  type CreateDepartmentRequest,
  type CreateHolidayRequest,
  type CreateShiftRequest,
  type AssignUserShiftRequest,
  type CreateSiteRequest,
  type CreateUserRequest,
  type DeviceDto,
  type ReplaceUserSitesRequest,
  type UpdateUserRequest,
  type UserDetailDto,
  type UserDto,
  type UserImportResponse,
  type UserImportValidateResponse,
  type DepartmentDto,
  type HolidayDto,
  type ShiftDto,
  type SiteDto,
  type SiteTestPointResponse,
  type SiteUserDto,
  type UpdateDepartmentRequest,
  type UpdateHolidayRequest,
  type UpdateShiftRequest,
  type UpdateSiteRequest,
} from "@/lib/api";
import type { AttendanceDay, AttendanceStatus, AuditLog, BlockReason, BlockedAttempt, Department, Device, Holiday, Punch, PunchReview, Setting, Shift, Site, User } from "@/lib/types";

import { adminApi as api } from "./session";
import { invalidateRefData } from "./ref-data";

/* ---------- departments ---------- */

export type DepartmentRow = Department & { isActive: boolean };
const toDepartmentRow = (d: DepartmentDto): DepartmentRow => ({ ...fromDepartment(d), isActive: d.is_active });

export const listDepartments = async () => (await api.all<DepartmentDto>("/departments")).map(toDepartmentRow);

export async function createDepartment(body: CreateDepartmentRequest) {
  const d = toDepartmentRow(await api.post<DepartmentDto>("/departments", body));
  invalidateRefData();
  return d;
}

export async function updateDepartment(id: string, body: UpdateDepartmentRequest) {
  const d = toDepartmentRow(await api.patch<DepartmentDto>(`/departments/${id}`, body));
  invalidateRefData();
  return d;
}

/* ---------- shifts ---------- */

/** Shift as the portal edits it: adds the optional per-shift early check-in window. */
export type ShiftRow = Shift & { earlyCheckInMin: number | null };
const toShiftRow = (s: ShiftDto): ShiftRow => ({ ...fromShift(s), earlyCheckInMin: s.early_checkin_min });

export const listShifts = async () => (await api.all<ShiftDto>("/shifts")).map(toShiftRow);
export const getShift = async (id: string) => toShiftRow(await api.get<ShiftDto>(`/shifts/${id}`));

export async function createShift(body: CreateShiftRequest) {
  const s = toShiftRow(await api.post<ShiftDto>("/shifts", body));
  invalidateRefData();
  return s;
}

export async function updateShift(id: string, body: UpdateShiftRequest) {
  const s = toShiftRow(await api.patch<ShiftDto>(`/shifts/${id}`, body));
  invalidateRefData();
  return s;
}

/* ---------- holidays ---------- */

export type HolidayRow = Holiday & { siteName: string | null; day: string };
const toHolidayRow = (h: HolidayDto): HolidayRow => ({ ...fromHoliday(h), siteName: h.site_name, day: h.day });

/** Holidays of one calendar year (the backend defaults to the current year). */
export const listHolidays = async (year: number) => (await api.all<HolidayDto>("/holidays", { year })).map(toHolidayRow);
export const createHoliday = async (body: CreateHolidayRequest) => toHolidayRow(await api.post<HolidayDto>("/holidays", body));
export const updateHoliday = async (id: string, body: UpdateHolidayRequest) =>
  toHolidayRow(await api.patch<HolidayDto>(`/holidays/${id}`, body));
export const deleteHoliday = (id: string) => api.delete<void>(`/holidays/${id}`);

/* ---------- sites ---------- */

export const listSites = async () => (await api.all<SiteDto>("/sites")).map(fromSite);
export const getSite = async (id: string) => fromSite(await api.get<SiteDto>(`/sites/${id}`));

export async function createSite(body: CreateSiteRequest) {
  const s = fromSite(await api.post<SiteDto>("/sites", body));
  invalidateRefData();
  return s;
}

export async function updateSite(id: string, body: UpdateSiteRequest) {
  const s = fromSite(await api.patch<SiteDto>(`/sites/${id}`, body));
  invalidateRefData();
  return s;
}

/** Soft delete. Refused with CONFLICT while users are still assigned. */
export async function deleteSite(id: string) {
  await api.delete<void>(`/sites/${id}`);
  invalidateRefData();
}

export const listSiteUsers = (id: string) => api.get<SiteUserDto[]>(`/sites/${id}/users`);

/** W12 "Test point": would a punch here be inside the fence? */
export const testSitePoint = (id: string, lat: number, lng: number, accuracyM = 0) =>
  api.get<SiteTestPointResponse>(`/sites/${id}/test-point`, { query: { lat, lng, accuracy_m: accuracyM } });

/* ---------- users ---------- */

/** UI user plus the names the API already sends, so lists needn't look them up. */
export type UserRow = User & {
  departmentName: string | null;
  managerName: string | null;
  groupId: string | null;
  groupName: string | null;
  siteNames: string[];
  shiftName: string | null;
  mfaEnabled: boolean;
  photoKey: string | null;
};

export const toUserRow = (u: UserDto): UserRow => ({
  ...fromUser(u),
  departmentName: u.department?.name ?? null,
  managerName: u.manager?.full_name ?? null,
  groupId: u.group?.id ?? null,
  groupName: u.group?.name ?? null,
  siteNames: u.sites.map((s) => s.name),
  shiftName: u.shift?.name ?? null,
  mfaEnabled: u.mfa_enabled,
  photoKey: u.profile_photo_key,
});

export const listUsers = async () => (await api.all<UserDto>("/users")).map(toUserRow);
export const getUser = (id: string) => api.get<UserDetailDto>(`/users/${id}`);
export const createUser = (body: CreateUserRequest) => api.post<UserDetailDto>("/users", body);
export const updateUser = (id: string, body: UpdateUserRequest) => api.patch<UserDetailDto>(`/users/${id}`, body);
export const deactivateUser = (id: string) => api.post<UserDetailDto>(`/users/${id}/deactivate`);
export const activateUser = (id: string) => api.post<UserDetailDto>(`/users/${id}/activate`);
export const replaceUserSites = (id: string, body: ReplaceUserSitesRequest) => api.put<UserDetailDto>(`/users/${id}/sites`, body);
/** Takes effect on effective_from; earlier days keep the old shift. */
export const assignUserShift = (id: string, body: AssignUserShiftRequest) => api.post<UserDetailDto>(`/users/${id}/shifts`, body);

export function uploadUserPhoto(id: string, photo: Blob) {
  const form = new FormData();
  form.append("photo", photo);
  return api.post<UserDetailDto>(`/users/${id}/photo`, form);
}

function csvForm(file: Blob) {
  const form = new FormData();
  form.append("file", file, "users.csv");
  return form;
}

/** Dry run: checks every row and saves nothing. */
export const validateUserImport = (file: Blob) => api.post<UserImportValidateResponse>("/users/import/validate", csvForm(file));
/** Saves each valid row; rows with errors are skipped and reported. */
export const importUsers = (file: Blob) => api.post<UserImportResponse>("/users/import", csvForm(file));

/* ---------- devices ---------- */

export type DeviceRow = Device & {
  user: { id: string; fullName: string; employeeCode: string };
  approvedBy: string | null;
  approvedAt: string | null;
  /** The user's other approved device, which approving this one revokes. */
  currentApproved: { id: string; model: string; platform: Device["platform"] } | null;
};

const toDeviceRow = (d: DeviceDto): DeviceRow => ({
  ...fromDevice(d),
  user: { id: d.user.id, fullName: d.user.full_name, employeeCode: d.user.employee_code },
  approvedBy: d.approved_by?.full_name ?? null,
  approvedAt: d.approved_at,
  currentApproved: d.current_approved_device
    ? { id: d.current_approved_device.id, model: d.current_approved_device.model ?? "", platform: d.current_approved_device.platform }
    : null,
});

export const listDevices = async () => (await api.all<DeviceDto>("/devices")).map(toDeviceRow);

/** A remark (1-255 characters) is required for every decision. */
export const decideDevice = async (id: string, action: "approve" | "reject" | "revoke", remark: string) =>
  toDeviceRow(await api.post<DeviceDto>(`/devices/${id}/${action}`, { remark }));

/* ---------- settings ---------- */

/** Phase 1 settings only; the API also returns Phase 2 keys. */
export const listSettings = async (): Promise<Setting[]> =>
  (await api.get<SettingDto[]>("/settings")).filter(isPortalSetting).map(fromSetting);

/** Super Admin only. Sends just the changed keys; every change is audited. */
export const updateSettings = async (changes: UpdateSettingsRequest) =>
  (await api.patch<SettingDto[]>("/settings", changes)).filter(isPortalSetting).map(fromSetting);

/* ---------- audit log ---------- */

/** Newest first. `from` is YYYY-MM-DD (business date) or omitted for all time; at most 5,000 rows. */
export const listAuditLogs = async (from?: string) =>
  (await api.all<AuditLogDto>("/audit-logs", { from, sort: "-created_at" })).map(fromAuditLog) as AuditLog[];

/** Audit entries for one record (e.g. an attendance day's edit history), newest first. */
export const listAuditFor = async (entityType: string, entityId: string) =>
  (await api.all<AuditLogDto>("/audit-logs", { entity_type: entityType, entity_id: entityId, sort: "-created_at" })).map(fromAuditLog) as AuditLog[];

/* ---------- attendance ---------- */

/** Attendance list row: the UI day plus the names the API sends. */
export type DayRow = AttendanceDay & {
  user: { id: string; fullName: string; employeeCode: string };
  departmentId: string | null;
  departmentName: string | null;
  shiftName: string | null;
  checkInSiteName: string | null;
  checkOutSiteName: string | null;
  isLate: boolean;
  isEarlyExit: boolean;
  overtimeMinutes: number;
};

export const toDayRow = (d: AttendanceDayDto): DayRow => ({
  ...fromAttendanceDay(d),
  user: { id: d.user.id, fullName: d.user.full_name, employeeCode: d.user.employee_code },
  departmentId: d.department?.id ?? null,
  departmentName: d.department?.name ?? null,
  shiftName: d.shift?.name ?? null,
  checkInSiteName: d.check_in_site?.name ?? null,
  checkOutSiteName: d.check_out_site?.name ?? null,
  isLate: d.flags.is_late,
  isEarlyExit: d.flags.is_early_exit,
  overtimeMinutes: d.overtime_minutes,
});

export interface AttendanceFilter {
  from: string;
  to: string;
  site_id?: string;
  department_id?: string;
  status?: AttendanceStatus[];
  search?: string;
}

/** Every day in the range (newest first), at most 5,000 rows. */
export const listAttendance = async (f: AttendanceFilter) =>
  (await api.all<AttendanceDayDto>("/attendance", { ...f, status: f.status?.join(","), sort: "-date" })).map(toDayRow);

export const getAttendanceDay = (id: string) => api.get<AttendanceDayDetailDto>(`/attendance/${id}`);

/** Times become MANUAL punches; the reason is required and audited. */
export const editAttendanceDay = (id: string, body: AttendanceEditRequest) =>
  api.patch<AttendanceDayDetailDto>(`/attendance/${id}`, body);

export { toAttendanceEditRequest };

/* ---------- punches ---------- */

export type PunchRow = Punch & {
  user: { id: string; fullName: string; employeeCode: string };
  siteName: string | null;
  deviceModel: string | null;
  devicePlatform: string | null;
  isOffline: boolean;
  selfieKey: string | null;
  reviewRemark: string | null;
};

const toPunchRow = (p: PunchDto): PunchRow => ({
  ...fromPunch(p),
  user: { id: p.user.id, fullName: p.user.full_name, employeeCode: p.user.employee_code },
  siteName: p.site?.name ?? null,
  deviceModel: p.device?.model ?? null,
  devicePlatform: p.device?.platform ?? null,
  isOffline: p.is_offline,
  selfieKey: p.selfie_key,
  reviewRemark: p.review_remark,
});

export const listPunches = async (f: { from: string; to: string; site_id?: string; user_id?: string }) =>
  (await api.all<PunchDto>("/punches", { ...f, sort: "-time" })).map(toPunchRow);

export const reviewPunch = (id: string, status: Exclude<PunchReview, "NONE">, remark?: string) =>
  api.patch<PunchReviewResponse>(`/punches/${id}/review`, { review_status: status, ...(remark ? { remark } : {}) });

/* ---------- blocked attempts ---------- */

export type BlockedRow = BlockedAttempt & {
  user: { id: string; fullName: string; employeeCode: string };
  nearestSiteName: string | null;
};

const toBlockedRow = (b: BlockedAttemptDto): BlockedRow => ({
  ...fromBlockedAttempt(b),
  user: { id: b.user.id, fullName: b.user.full_name, employeeCode: b.user.employee_code },
  nearestSiteName: b.nearest_site?.name ?? null,
});

export const listBlockedAttempts = async (f: { from: string; to: string; reason?: BlockReason[]; user_id?: string }) =>
  (await api.all<BlockedAttemptDto>("/blocked-attempts", { ...f, reason: f.reason?.join(","), sort: "-time" })).map(toBlockedRow);

/** Just the count for one day (KPI cards). */
export async function countBlockedAttempts(from: string, to: string) {
  const res = await api.page<BlockedAttemptDto>("/blocked-attempts", { from, to, limit: 1 });
  return { total: res.meta.total, byReason: (res.meta as BlockedAttemptListMeta).summary ?? {} };
}

/* ---------- dashboard ---------- */

export type BoardState = "CHECKED_IN" | "CHECKED_OUT" | "NOT_YET_IN" | "ABSENT" | "OFF";

export interface BoardRow {
  user: { id: string; employee_code: string; full_name: string };
  department: { id: string; name: string } | null;
  shift?: { id: string; name: string; start: string; end: string } | null;
  state: BoardState;
  status: AttendanceStatus | null;
  attendance_day_id: string | null;
  check_in_at: string | null;
  check_in_site: { id: string; name: string } | null;
  check_out_at: string | null;
  /** Live for an open session. */
  worked_minutes: number;
  late_minutes: number;
  is_late: boolean;
  selfie_key: string | null;
}

export interface BoardCounts {
  total_tracked: number;
  checked_in: number;
  present_today: number;
  late: number;
  not_yet_in: number;
  checked_out: number;
  absent: number;
  off: number;
  on_leave: number;
  blocked_attempts: number;
}

/** GET /dashboard/today: every tracked employee's state today plus the KPI counts. */
export async function loadToday(f: { site_id?: string; department_id?: string }) {
  type Res = ListResponse<BoardRow> & { counts: BoardCounts; date: string };
  const rows: BoardRow[] = [];
  let first: Res | null = null;
  for (let page = 1; page <= 50; page++) {
    const res = await api.request<Res>("GET", "/dashboard/today", { query: { ...f, page, limit: 100 }, raw: true });
    first ??= res;
    rows.push(...res.data);
    if (rows.length >= res.meta.total || !res.data.length) break;
  }
  return { rows, counts: first!.counts, date: first!.date };
}

/* ---------- reports ---------- */

export interface ReportColumn {
  key: string;
  header: string;
  width?: number;
}
export interface ReportPreview {
  title: string;
  columns: ReportColumn[];
  rows: Record<string, string | number | null>[];
  total: number;
}

/** GET /reports/:type: one page of the report (the server builds the whole report). */
export async function previewReport(path: string, filters: Record<string, string | undefined>, page = 1, limit = 100): Promise<ReportPreview> {
  const res = await api.request<{ data: Omit<ReportPreview, "total">; meta: { total: number } }>("GET", `/reports/${path}`, {
    query: { ...filters, page, limit },
    raw: true,
  });
  return { ...res.data, total: res.meta.total };
}

export type ReportExportStatus = {
  id: string;
  report_type: string;
  format: "XLSX" | "PDF";
  status: "QUEUED" | "PROCESSING" | "DONE" | "FAILED";
  row_count: number | null;
  error: string | null;
  download_url: string | null;
};

/**
 * POST /reports/export. Small reports come back as the file (saved right away); big ones
 * (over 5,000 rows) are queued and return an id to poll with getReportExport.
 */
export async function exportReport(reportType: string, format: "XLSX" | "PDF", filters: Record<string, unknown>, filename: string) {
  const out = await api.post<Blob | { id: string; status: "QUEUED" }>("/reports/export", { report_type: reportType, format, filters });
  if (out instanceof Blob) {
    saveBlob(out, filename);
    return { queued: false as const };
  }
  return { queued: true as const, id: out.id };
}

export const getReportExport = (id: string) => api.get<ReportExportStatus>(`/reports/exports/${id}`);

/* ---------- Phase 2: overtime ---------- */

/** Every overtime request whose attendance date is in the range (YYYY-MM-DD, inclusive), newest first. */
export const listOvertime = async (f: { from: string; to: string }) =>
  (await api.all<OvertimeRequestDto>("/overtime-requests", f)).map(fromOvertimeRequest);

/** POST /overtime-requests/:id/approve | reject. The server refuses your own overtime and anything no longer pending. */
export const decideOvertime = async (id: string, action: "approve" | "reject", remark?: string) =>
  fromOvertimeRequest(await api.post<OvertimeRequestDto>(`/overtime-requests/${id}/${action}`, remark ? { remark } : {}));

/** Setting overtime_min_threshold, or null when it can't be read (e.g. the role may not list settings). */
export async function getOvertimeThreshold(): Promise<number | null> {
  try {
    const list = await api.get<{ key: string; value: unknown }[]>("/settings");
    const v = list.find((x) => x.key === "overtime_min_threshold")?.value;
    return typeof v === "number" ? v : null;
  } catch {
    return null;
  }
}

/* ---------- Phase 2: alerts ---------- */

/** Every alert raised in the range (YYYY-MM-DD, inclusive, business time zone), newest first. */
export const listAlerts = async (f: { from: string; to: string }) => (await api.all<AlertDto>("/alerts", f)).map(fromAlert);

/** Open alerts for the top-bar bell: the total and the newest few. */
export async function openAlertsSummary(limit = 6) {
  const res = await api.page<AlertDto>("/alerts", { status: "OPEN", page: 1, limit });
  return { total: res.meta.total, latest: res.data.map(fromAlert) };
}

/** An open alert by id (there is no GET /alerts/:id), for bell links outside the page's date range. */
export const findOpenAlert = async (id: string) =>
  (await api.all<AlertDto>("/alerts", { status: "OPEN" })).map(fromAlert).find((a) => a.id === id) ?? null;

/** Both need a remark (1–255 characters). Closing works from OPEN or ACKNOWLEDGED. */
export const acknowledgeAlert = async (id: string, remark: string) => fromAlert(await api.post<AlertDto>(`/alerts/${id}/acknowledge`, { remark }));
export const closeAlert = async (id: string, remark: string) => fromAlert(await api.post<AlertDto>(`/alerts/${id}/close`, { remark }));

/* ---------- Phase 2: live map ---------- */

/** Checked-in users with their latest position, plus the sites (with fences) they refer to. */
export async function getLiveMap(f: { site_id?: string; department_id?: string }) {
  const res = await api.get<LiveMapResponse>("/live-map", { query: f });
  return { positions: res.users.map(fromLiveMapUser), sites: res.sites.map(fromSite), pingIntervalMin: res.ping_interval_min ?? 15 };
}

/** One person's day: every ping and punch in time order (pings sent late after a network gap included). */
export async function getDayRoute(userId: string, date?: string) {
  const res = await api.get<RouteResponse>("/live-map/route", { query: { user_id: userId, date } });
  return {
    ...res,
    points: res.points.flatMap((p) => (p.latitude != null && p.longitude != null ? [{ ...p, position: { lat: p.latitude, lng: p.longitude } }] : [])),
    gaps: res.points.filter((p) => p.latitude == null || p.longitude == null).length,
  };
}

/* ---------- files ---------- */

/** A 5-minute link to a private file (selfie, profile photo). */
export const signedUrl = async (key: string) => (await api.get<{ url: string; expires_in: number }>("/files/signed-url", { query: { key } })).url;

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** GET a file (an XLSX export, the CSV template) and save it in the browser. */
export async function downloadFile(path: string, filename: string, query?: Record<string, string | number | boolean | undefined>) {
  saveBlob(await api.request<Blob>("GET", path, { query }), filename);
}

export type { Site };

/* ---------- GET /dev/otps  (DEV ONLY, Super Admin; 404 when real SMS is configured) ---------- */

export interface DevOtp {
  phone: string;
  otp: string;
  sent_at: string;
  expires_at: string;
  expired: boolean;
  /** false when a newer OTP was sent to the same phone (this one no longer works). */
  latest: boolean;
  user: { full_name: string; employee_code: string } | null;
}

export const listDevOtps = () => api.get<DevOtp[]>("/dev/otps");
