/**
 * Convert between API payloads (snake_case, nested refs) and the portal's UI types in
 * lib/types.ts (camelCase, flat ids). lib/admin-portal/api.ts runs every response through one
 * of the `from…` mappers here.
 */

import type {
  Alert,
  AnalyticsOverview,
  ApiKey,
  AttendanceDay,
  AuditLog,
  BlockedAttempt,
  Company,
  Department,
  Device,
  FaceProfile,
  Holiday,
  HrmsSyncRun,
  LeaveAdjustment,
  LeaveBalance,
  LeaveRequest,
  LeaveType,
  Regularization,
  LivePosition,
  OvertimeRequest,
  Punch,
  Setting,
  Shift,
  Site,
  User,
  Webhook,
  WebhookDelivery,
} from "@/lib/types";
import type { AlertDto } from "./alerts";
import type { AttendanceDayDto, AttendanceEditRequest } from "./attendance";
import type { AuditLogDto } from "./audit-logs";
import type { BlockedAttemptDto } from "./blocked-attempts";
import type { DepartmentDto } from "./departments";
import type { DeviceDto } from "./devices";
import type { CreateHolidayRequest, HolidayDto } from "./holidays";
import type { CreateLeaveTypeRequest, LeaveTypeDto } from "./leave-types";
import type { LeaveAdjustmentDto, LeaveBalanceDto, LeaveRequestDto } from "./leaves";
import type { RegularizationDto } from "./regularizations";
import type { FaceProfileDto } from "./face";
import type { HrmsSyncRunDto } from "./hrms-sync";
import type { AnalyticsOverviewDto } from "./analytics";
import type { CompanyDto } from "./companies";
import type { LiveMapUserDto } from "./live-map";
import type { OvertimePersonDto, OvertimeRequestDto } from "./overtime";
import type { ApiKeyDto } from "./api-keys";
import type { WebhookDeliveryDto, WebhookDto, WebhookRequest } from "./webhooks";
import type { PunchDto } from "./punches";
import type { SettingDto, SettingKey } from "./settings";
import type { CreateShiftRequest, ShiftDto } from "./shifts";
import type { CreateSiteRequest, SiteDto } from "./sites";
import type { CreateUserRequest, UserDto } from "./users";

/* ====================== API → UI ====================== */

export const fromDepartment = (d: DepartmentDto): Department => ({ id: d.id, name: d.name, code: d.code });

export const fromSite = (s: SiteDto): Site => ({
  id: s.id,
  code: s.code,
  name: s.name,
  address: s.address ?? "",
  geofenceType: s.geofence_type,
  center: s.center,
  radiusM: s.radius_m,
  polygon: s.polygon,
  maxAccuracyM: s.max_accuracy_m,
  allowedFrom: s.allowed_from,
  allowedTo: s.allowed_to,
  status: s.status,
  assignedUsers: s.assigned_users,
});

export const fromShift = (s: ShiftDto): Shift => ({
  id: s.id,
  name: s.name,
  start: s.start_time,
  end: s.end_time,
  isNightShift: s.is_night_shift,
  graceMin: s.grace_min,
  halfDayMin: s.half_day_min,
  fullDayMin: s.full_day_min,
  weekOffDays: s.week_off_days,
  isActive: s.is_active,
  users: s.users ?? 0,
});

export const fromUser = (u: UserDto): User => {
  const primary = u.sites.find((s) => s.is_primary) ?? u.sites[0];
  return {
    id: u.id,
    employeeCode: u.employee_code,
    fullName: u.full_name,
    phone: u.phone,
    email: u.email,
    role: u.role,
    status: u.status,
    departmentId: u.department?.id ?? "",
    managerId: u.manager?.id ?? null,
    designation: u.designation ?? "",
    dateOfJoining: u.date_of_joining ?? "",
    siteIds: u.sites.map((s) => s.id),
    primarySiteId: primary?.id ?? "",
    shiftId: u.shift?.id ?? "",
    deviceStatus: u.device?.status ?? null,
    isAttendanceTracked: u.is_attendance_tracked,
    lastLoginAt: u.last_login_at,
  };
};

export const fromDevice = (d: DeviceDto): Device => ({
  id: d.id,
  userId: d.user.id,
  deviceUid: d.device_uid,
  platform: d.platform,
  model: d.model ?? "",
  osVersion: d.os_version ?? "",
  appVersion: d.app_version ?? "",
  isRooted: d.is_rooted,
  isEmulator: d.is_emulator,
  status: d.status,
  createdAt: d.requested_at,
  lastSeenAt: d.last_seen_at,
  remark: d.remark,
});

export const fromAttendanceDay = (d: AttendanceDayDto): AttendanceDay => ({
  id: d.id,
  userId: d.user.id,
  date: d.date,
  shiftId: d.shift?.id ?? "",
  checkInAt: d.check_in_at,
  checkOutAt: d.check_out_at,
  checkInSiteId: d.check_in_site?.id ?? null,
  checkOutSiteId: d.check_out_site?.id ?? null,
  status: d.status,
  workedMinutes: d.worked_minutes,
  lateMinutes: d.late_minutes,
  earlyExitMinutes: d.early_exit_minutes,
  isAutoCheckout: d.flags.is_auto_checkout,
  isManuallyEdited: d.flags.is_manually_edited,
  workedOnOffDay: d.flags.worked_on_off_day,
  // The list has no punch ids; the day detail has the punches themselves.
  checkInPunchId: null,
  checkOutPunchId: null,
});

export const fromPunch = (p: PunchDto): Punch => ({
  id: p.id,
  userId: p.user.id,
  attendanceDayId: p.attendance_day_id,
  type: p.punch_type,
  source: p.source,
  serverTime: p.server_time,
  deviceTime: p.device_time,
  siteId: p.site?.id ?? null,
  location: p.latitude != null && p.longitude != null ? { lat: p.latitude, lng: p.longitude } : null,
  accuracyM: p.accuracy_m,
  distanceFromSiteM: p.distance_from_site_m,
  deviceId: null,
  timeMismatch: p.time_mismatch,
  review: p.review_status,
});

export const fromBlockedAttempt = (b: BlockedAttemptDto): BlockedAttempt => ({
  id: b.id,
  userId: b.user.id,
  attemptType: b.attempt_type,
  reason: b.reason,
  serverTime: b.server_time,
  location: b.latitude != null && b.longitude != null ? { lat: b.latitude, lng: b.longitude } : null,
  accuracyM: b.accuracy_m,
  nearestSiteId: b.nearest_site?.id ?? null,
  distanceFromSiteM: b.distance_from_site_m,
  deviceUid: b.device_uid ?? "",
  deviceModel: b.device?.model ?? "",
  isMocked: b.is_mocked ?? false,
  isRooted: b.is_rooted ?? false,
  source: b.source,
  details: b.details ?? {},
});

/** The overtime endpoint sends people with camelCase keys; accept either spelling. */
const otName = (p: OvertimePersonDto | null) => (p ? (p.full_name ?? p.fullName ?? "") : null);
const otCode = (p: OvertimePersonDto) => p.employee_code ?? p.employeeCode ?? "";

export const fromOvertimeRequest = (o: OvertimeRequestDto): OvertimeRequest => ({
  id: o.id,
  attendanceDayId: o.attendance_day_id,
  userId: o.user.id,
  userName: otName(o.user) ?? "",
  employeeCode: otCode(o.user),
  date: o.attendance_date,
  shiftName: o.shift?.name ?? null,
  workedMinutes: o.worked_minutes ?? 0,
  overtimeMinutes: o.overtime_minutes,
  approvedOvertimeMinutes: o.approved_overtime_minutes ?? null,
  status: o.status,
  approverId: o.approver?.id ?? null,
  approverName: otName(o.approver) || null,
  approverRemark: o.approver_remark,
  requestedAt: o.created_at,
  decidedAt: o.decided_at,
});

export const fromAlert = (a: AlertDto): Alert => ({
  id: a.id,
  type: a.alert_type,
  severity: a.severity,
  userId: a.user_id ?? a.user.id,
  userName: a.user.full_name,
  employeeCode: a.user.employee_code,
  siteId: a.site_id ?? a.site?.id ?? null,
  siteName: a.site?.name ?? null,
  message: a.message,
  data: a.data ?? {},
  status: a.status,
  createdAt: a.created_at,
  acknowledgedBy: a.acknowledged_by ?? a.acknowledged_by_user?.id ?? null,
  acknowledgedByName: a.acknowledged_by_user?.full_name ?? null,
  acknowledgedAt: a.acknowledged_at,
  closedAt: a.closed_at,
  remark: a.remark,
});

export const fromLiveMapUser = (e: LiveMapUserDto): LivePosition => ({
  userId: e.user.id,
  userName: e.user.full_name,
  employeeCode: e.user.employee_code,
  attendanceDayId: e.attendance_day_id,
  status: e.status,
  siteId: e.site_id,
  insideSiteId: e.inside_site_id,
  inside: e.inside,
  stale: e.stale,
  position: e.latitude != null && e.longitude != null ? { lat: e.latitude, lng: e.longitude } : null,
  positionAt: e.position_at,
  accuracyM: e.accuracy_m,
  lastSeenAt: e.last_seen_at,
  batteryPct: e.battery_pct,
  locationEnabled: e.location_enabled,
});

export const fromHoliday = (h: HolidayDto): Holiday => ({
  id: h.id,
  date: h.holiday_date,
  name: h.name,
  siteId: h.site_id,
  isOptional: h.is_optional,
});

export const fromLeaveRequest = (r: LeaveRequestDto): LeaveRequest => ({
  id: r.id,
  userId: r.user.id,
  appliedAt: r.applied_at,
  fromDate: r.from_date,
  toDate: r.to_date,
  days: r.days,
  halfDay: r.half_day,
  reason: r.reason,
  attachment: r.attachment
    ? { key: r.attachment.key, fileName: r.attachment.file_name, sizeBytes: r.attachment.size_bytes, mimeType: r.attachment.mime_type }
    : null,
  status: r.status,
  approverId: r.approver?.id ?? null,
  decidedAt: r.decided_at,
  remark: r.remark,
});

export const fromAuditLog = (a: AuditLogDto): AuditLog => ({
  id: Number(a.id),
  createdAt: a.created_at,
  actorId: a.actor?.id ?? null,
  actorName: a.actor?.full_name ?? null,
  actorRole: a.actor_role,
  action: a.action,
  entityType: a.entity_type,
  entityId: a.entity_id ?? "",
  entityLabel: `${a.entity_type} ${a.entity_id ?? ""}`.trim(),
  reason: a.reason,
  ipAddress: a.ip_address ?? "",
  before: a.before,
  after: a.after,
});

/** Group and unit are display-only, so they live here rather than in the API. */
const SETTING_META: Record<SettingKey, Pick<Setting, "group" | "unit">> = {
  max_accuracy_m: { group: "Location", unit: "m" },
  max_location_age_s: { group: "Location", unit: "s" },
  default_radius_m: { group: "Location", unit: "m" },
  strict_accuracy_buffer: { group: "Location" },
  early_checkin_min: { group: "Attendance", unit: "min" },
  auto_checkout_after_min: { group: "Attendance", unit: "min" },
  phone_time_diff_flag_min: { group: "Attendance", unit: "min" },
  selfie_retention_days: { group: "Selfie", unit: "days" },
  auto_approve_first_device: { group: "Devices" },
  otp_expiry_s: { group: "Security", unit: "s" },
  otp_max_attempts: { group: "Security" },
  timezone: { group: "General" },
  min_app_version: { group: "App" },
  privacy_policy_url: { group: "App" },
  privacy_policy_version: { group: "App" },
};

/** Settings the portal shows; the API also returns Phase 2 keys. */
export const isPortalSetting = (s: { key: string }): s is SettingDto => s.key in SETTING_META;

export const fromSetting = (s: SettingDto): Setting => ({
  key: s.key,
  value: s.value,
  description: s.description ?? "",
  ...(SETTING_META[s.key] ?? { group: "General" }),
  defaultValue: s.default,
  updatedAt: s.updated_at,
  updatedBy: s.updated_by?.full_name ?? null,
});

/* ====================== UI → API ====================== */

/** Sends only the geometry for the chosen fence type: CIRCLE center + radius, or POLYGON points. */
export const toCreateSiteRequest = (s: Omit<Site, "id" | "assignedUsers">): CreateSiteRequest => ({
  code: s.code,
  name: s.name,
  address: s.address || null,
  geofence_type: s.geofenceType,
  ...(s.geofenceType === "CIRCLE" ? { center: s.center, radius_m: s.radiusM } : { polygon: s.polygon }),
  max_accuracy_m: s.maxAccuracyM,
  allowed_from: s.allowedFrom,
  allowed_to: s.allowedTo,
  status: s.status,
});

export const toCreateShiftRequest = (
  s: Omit<Shift, "id" | "users" | "isNightShift">,
  earlyCheckinMin: number | null = null,
): CreateShiftRequest => ({
  name: s.name,
  start_time: s.start,
  end_time: s.end,
  grace_min: s.graceMin,
  half_day_min: s.halfDayMin,
  full_day_min: s.fullDayMin,
  early_checkin_min: earlyCheckinMin,
  week_off_days: s.weekOffDays,
});

export const toCreateHolidayRequest = (h: Omit<Holiday, "id">): CreateHolidayRequest => ({
  holiday_date: h.date,
  name: h.name,
  site_id: h.siteId,
  is_optional: h.isOptional,
});

export const toCreateUserRequest = (
  u: Omit<User, "id" | "status" | "deviceStatus" | "lastLoginAt">,
  shiftEffectiveFrom: string,
): CreateUserRequest => ({
  employee_code: u.employeeCode,
  full_name: u.fullName,
  phone: u.phone,
  email: u.email,
  role: u.role,
  department_id: u.departmentId || null,
  manager_id: u.managerId,
  designation: u.designation || null,
  date_of_joining: u.dateOfJoining || null,
  site_ids: u.siteIds,
  primary_site_id: u.primarySiteId,
  shift_id: u.shiftId,
  shift_effective_from: shiftEffectiveFrom,
  is_attendance_tracked: u.isAttendanceTracked,
});

/** Only send what changed, plus the mandatory reason. Times can be set, not cleared. */
export const toAttendanceEditRequest = (
  before: AttendanceDay,
  after: Pick<AttendanceDay, "checkInAt" | "checkOutAt" | "status">,
  reason: string,
): AttendanceEditRequest => ({
  ...(after.checkInAt && after.checkInAt !== before.checkInAt ? { check_in_at: after.checkInAt } : {}),
  ...(after.checkOutAt && after.checkOutAt !== before.checkOutAt ? { check_out_at: after.checkOutAt } : {}),
  ...(after.status !== before.status ? { status: after.status } : {}),
  reason,
});

export const fromLeaveBalance = (b: LeaveBalanceDto): LeaveBalance => ({
  userId: b.user.id,
  year: b.year,
  opening: b.opening,
  credited: b.credited,
  lastCredit: b.last_credit,
  adjustedThisMonth: b.adjusted_this_month,
  used: b.used,
  adjusted: b.adjusted,
  balance: b.balance,
});

export const fromLeaveAdjustment = (a: LeaveAdjustmentDto): LeaveAdjustment => ({
  id: a.id,
  userId: a.user_id,
  year: a.year,
  days: a.days,
  reason: a.reason,
  adjustedByName: a.adjusted_by?.full_name ?? null,
  createdAt: a.created_at,
});

export const fromLeaveType = (t: LeaveTypeDto): LeaveType => ({
  id: t.id,
  code: t.code,
  name: t.name,
  isPaid: t.is_paid,
  yearlyQuota: t.yearly_quota,
  carryForwardMax: t.carry_forward_max,
  allowHalfDay: t.allow_half_day,
  attachmentRule: t.attachment_rule,
  attachmentAfterDays: t.attachment_after_days,
  isActive: t.is_active,
});

export const toLeaveTypeRequest = (t: Omit<LeaveType, "id">): CreateLeaveTypeRequest => ({
  code: t.code,
  name: t.name,
  is_paid: t.isPaid,
  yearly_quota: t.yearlyQuota,
  carry_forward_max: t.carryForwardMax,
  allow_half_day: t.allowHalfDay,
  attachment_rule: t.attachmentRule,
  attachment_after_days: t.attachmentRule === "REQUIRED_ABOVE_DAYS" ? t.attachmentAfterDays : null,
  is_active: t.isActive,
});

export const fromRegularization = (r: RegularizationDto): Regularization => ({
  id: r.id,
  userId: r.user.id,
  requestedAt: r.requested_at,
  date: r.date,
  type: r.type,
  requestedIn: r.requested_in,
  requestedOut: r.requested_out,
  recordedIn: r.recorded_in,
  recordedOut: r.recorded_out,
  reason: r.reason,
  status: r.status,
  approverId: r.approver?.id ?? null,
  decidedAt: r.decided_at,
  remark: r.remark,
});

export const fromFaceProfile = (f: FaceProfileDto): FaceProfile => ({
  userId: f.user_id,
  status: f.status,
  photos: f.photos.map((p) => ({ pose: p.pose, url: p.url, capturedAt: p.captured_at })),
  enrolledAt: f.enrolled_at,
  enrolledBy: f.enrolled_by?.full_name ?? null,
  reenrolReason: f.reenrol_reason,
  attentionReason: f.attention_reason,
});

export const fromHrmsSyncRun = (r: HrmsSyncRunDto): HrmsSyncRun => ({
  id: r.id,
  source: r.source,
  fileName: r.file_name,
  status: r.status,
  startedAt: r.started_at,
  finishedAt: r.finished_at,
  startedBy: r.started_by?.full_name ?? null,
  counts: {
    totalRows: r.counts.total_rows,
    created: r.counts.created,
    updated: r.counts.updated,
    deactivated: r.counts.deactivated,
    reactivated: r.counts.reactivated,
    unchanged: r.counts.unchanged,
    errors: r.counts.errors,
  },
  error: r.error,
  rows: (r.rows ?? []).map((x) => ({ row: x.row, employeeCode: x.employee_code, result: x.result, message: x.message })),
});

export const fromAnalyticsOverview = (a: AnalyticsOverviewDto): AnalyticsOverview => ({
  from: a.from,
  to: a.to,
  scope: a.scope,
  totals: {
    employees: a.totals.employees,
    attendancePct: a.totals.attendance_pct,
    latePct: a.totals.late_pct,
    lateCount: a.totals.late_count,
    blockedAttempts: a.totals.blocked_attempts,
  },
  months: a.months.map((m) => ({
    month: m.month,
    attendancePct: m.attendance_pct,
    latePct: m.late_pct,
    lateCount: m.late_count,
    blockedAttempts: m.blocked_attempts,
  })),
  departments: a.departments.map((d) => ({
    departmentId: d.department_id,
    departmentName: d.department_name,
    employees: d.employees,
    attendancePct: d.attendance_pct,
    latePct: d.late_pct,
    lateCount: d.late_count,
  })),
  blockedByReason: a.blocked_by_reason.map((r) => ({ reason: r.reason, count: r.count })),
});

export const fromCompany = (c: CompanyDto): Company => ({
  id: c.id,
  code: c.code,
  name: c.name,
  isDefault: c.is_default,
  isActive: c.is_active,
  people: c.people_count,
  createdAt: c.created_at,
});

export const fromApiKey = (k: ApiKeyDto): ApiKey => ({
  id: k.id,
  name: k.name,
  prefix: k.prefix,
  scopes: k.scopes,
  status: k.status,
  createdAt: k.created_at,
  createdBy: k.created_by?.full_name ?? null,
  expiresAt: k.expires_at,
  lastUsedAt: k.last_used_at,
  revokedAt: k.revoked_at,
  revokedBy: k.revoked_by?.full_name ?? null,
  revokeReason: k.revoke_reason,
});

export const fromWebhook = (w: WebhookDto): Webhook => ({
  id: w.id,
  url: w.url,
  events: w.events,
  isActive: w.is_active,
  secretPrefix: w.secret_prefix,
  createdAt: w.created_at,
  createdBy: w.created_by?.full_name ?? null,
  lastDelivery: w.last_delivery && { at: w.last_delivery.at, success: w.last_delivery.success, httpStatus: w.last_delivery.http_status },
});

export const toWebhookRequest = (w: Pick<Webhook, "url" | "events" | "isActive">): WebhookRequest => ({
  url: w.url.trim(),
  events: w.events,
  is_active: w.isActive,
});

export const fromWebhookDelivery = (d: WebhookDeliveryDto): WebhookDelivery => ({
  id: d.id,
  webhookId: d.webhook_id,
  event: d.event,
  eventId: d.event_id,
  at: d.created_at,
  success: d.success,
  httpStatus: d.http_status,
  error: d.error,
  durationMs: d.duration_ms,
  attempts: d.attempts,
  requestHeaders: d.request_headers,
  requestBody: d.request_body,
  responseBody: d.response_body,
});
