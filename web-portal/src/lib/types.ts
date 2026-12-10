/** Domain types from the BRD (sections 6 and 7). */

export type Role = "SUPER_ADMIN" | "ADMIN" | "MANAGER" | "EMPLOYEE";
export type UserStatus = "ACTIVE" | "INACTIVE";
export type DeviceStatus = "PENDING" | "APPROVED" | "REJECTED" | "REVOKED";
/** WEB = employee web pages (browser-generated device ID). */
export type Platform = "ANDROID" | "IOS" | "WEB";
export type GeofenceType = "CIRCLE" | "POLYGON";
export type SiteStatus = "ACTIVE" | "INACTIVE";
export type PunchType = "CHECK_IN" | "CHECK_OUT";
export type PunchSource = "MOBILE" | "AUTO" | "MANUAL";
export type PunchReview = "NONE" | "SUSPICIOUS" | "VERIFIED";
export type AttendanceStatus =
  | "PRESENT"
  | "LATE"
  | "HALF_DAY"
  | "ABSENT"
  | "MISSED_CHECKOUT"
  | "WEEK_OFF"
  | "HOLIDAY";
export type BlockReason =
  | "LOCATION_OFF"
  | "PERMISSION_DENIED"
  | "MOCK_LOCATION"
  | "STALE_LOCATION"
  | "LOW_ACCURACY"
  | "OUTSIDE_GEOFENCE"
  | "OUTSIDE_SHIFT_WINDOW"
  | "DEVICE_NOT_APPROVED"
  | "DEVICE_COMPROMISED"
  | "ALREADY_CHECKED_IN"
  | "NOT_CHECKED_IN"
  | "SELFIE_REQUIRED"
  | "SELFIE_INVALID";

export interface LatLng {
  lat: number;
  lng: number;
}

export interface Department {
  id: string;
  name: string;
  code: string;
}

export interface Site {
  id: string;
  code: string;
  name: string;
  address: string;
  geofenceType: GeofenceType;
  center: LatLng;
  radiusM: number | null;
  polygon: LatLng[] | null;
  maxAccuracyM: number | null;
  allowedFrom: string | null;
  allowedTo: string | null;
  status: SiteStatus;
  assignedUsers: number;
}

export interface Shift {
  id: string;
  name: string;
  start: string;
  end: string;
  isNightShift: boolean;
  graceMin: number;
  halfDayMin: number;
  fullDayMin: number;
  weekOffDays: number[];
  isActive: boolean;
  users: number;
}

export interface User {
  id: string;
  employeeCode: string;
  fullName: string;
  phone: string;
  email: string | null;
  role: Role;
  status: UserStatus;
  departmentId: string;
  managerId: string | null;
  designation: string;
  dateOfJoining: string;
  siteIds: string[];
  primarySiteId: string;
  shiftId: string;
  deviceStatus: DeviceStatus | null;
  isAttendanceTracked: boolean;
  lastLoginAt: string | null;
}

export interface Device {
  id: string;
  userId: string;
  deviceUid: string;
  platform: Platform;
  model: string;
  osVersion: string;
  appVersion: string;
  isRooted: boolean;
  isEmulator: boolean;
  status: DeviceStatus;
  createdAt: string;
  lastSeenAt: string | null;
  remark: string | null;
}

export interface Punch {
  id: string;
  userId: string;
  attendanceDayId: string;
  type: PunchType;
  source: PunchSource;
  serverTime: string;
  deviceTime: string | null;
  siteId: string | null;
  location: LatLng | null;
  accuracyM: number | null;
  distanceFromSiteM: number | null;
  deviceId: string | null;
  timeMismatch: boolean;
  review: PunchReview;
}

export interface AttendanceDay {
  id: string;
  userId: string;
  date: string;
  shiftId: string;
  checkInAt: string | null;
  checkOutAt: string | null;
  checkInSiteId: string | null;
  checkOutSiteId: string | null;
  status: AttendanceStatus;
  workedMinutes: number;
  lateMinutes: number;
  earlyExitMinutes: number;
  isAutoCheckout: boolean;
  isManuallyEdited: boolean;
  workedOnOffDay: boolean;
  checkInPunchId: string | null;
  checkOutPunchId: string | null;
}

export interface BlockedAttempt {
  id: string;
  userId: string;
  attemptType: PunchType;
  reason: BlockReason;
  serverTime: string;
  location: LatLng | null;
  accuracyM: number | null;
  nearestSiteId: string | null;
  distanceFromSiteM: number | null;
  deviceUid: string;
  deviceModel: string;
  isMocked: boolean;
  isRooted: boolean;
  source: "SERVER" | "CLIENT";
  details: Record<string, unknown>;
}

export interface Holiday {
  id: string;
  date: string;
  name: string;
  siteId: string | null;
  isOptional: boolean;
}

export interface AuditLog {
  id: number;
  createdAt: string;
  actorId: string | null;
  actorName?: string | null;
  actorRole?: Role | null;
  action: string;
  entityType: string;
  entityId: string;
  entityLabel: string;
  reason: string | null;
  ipAddress: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
}

export interface Setting {
  key: string;
  value: number | boolean | string;
  description: string;
  unit?: string;
  group: "Location" | "Attendance" | "Selfie" | "Devices" | "Security" | "App" | "General";
  /** Built-in default. */
  defaultValue?: number | boolean | string;
  updatedAt?: string | null;
  updatedBy?: string | null;
}

/* ---------- Phase 2 (BRD section 9) ---------- */

/** BRD 9.2 request_status, shared by leave, regularization and overtime requests. */
export type RequestStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";

/** BRD 9.2 overtime_requests (OT-01): minutes beyond the shift's full day, needs approval to count. */
export interface OvertimeRequest {
  id: string;
  attendanceDayId: string;
  userId: string;
  userName: string;
  employeeCode: string;
  date: string;
  /** Only the name comes with the request; times come from the shifts list. */
  shiftName: string | null;
  workedMinutes: number;
  overtimeMinutes: number;
  /** Minutes counted on the attendance day after the decision. */
  approvedOvertimeMinutes: number | null;
  status: RequestStatus;
  approverId: string | null;
  approverName: string | null;
  approverRemark: string | null;
  requestedAt: string;
  decidedAt: string | null;
}

/** BRD 9.2 alert_type (values from ALT-01). */
export type AlertType =
  | "MOCK_LOCATION_ATTEMPT"
  | "DEVICE_COMPROMISED"
  | "LEFT_SITE"
  | "LOCATION_OFF_DURING_SHIFT"
  | "NEW_DEVICE"
  | "REPEATED_BLOCKS";
export type AlertSeverity = "LOW" | "MEDIUM" | "HIGH";
/** BRD 9.2 alert_status. */
export type AlertStatus = "OPEN" | "ACKNOWLEDGED" | "CLOSED";

/** BRD 9.2 alerts (ALT-01..03). */
export interface Alert {
  id: string;
  type: AlertType;
  severity: AlertSeverity;
  userId: string;
  userName: string;
  employeeCode: string;
  siteId: string | null;
  siteName: string | null;
  message: string;
  /** Related ids (BRD `data` jsonb), e.g. attendance_day_id, device_id. */
  data: Record<string, unknown>;
  status: AlertStatus;
  createdAt: string;
  acknowledgedBy: string | null;
  acknowledgedByName: string | null;
  acknowledgedAt: string | null;
  closedAt: string | null;
  /** Latest remark: given on acknowledge, replaced on close. */
  remark: string | null;
}

/** Live map entry (BRD MAP-01): latest known position of a checked-in user, from the last ping or punch. */
export interface LivePosition {
  userId: string;
  userName: string;
  employeeCode: string;
  attendanceDayId: string;
  status: AttendanceStatus;
  /** Site the user checked in at. */
  siteId: string | null;
  /** Site whose fence contains the position. */
  insideSiteId: string | null;
  /** Inside the check-in site; null when there is no position. */
  inside: boolean | null;
  /** No position, or the position is older than 30 minutes (worked out by the server). */
  stale: boolean;
  position: LatLng | null;
  positionAt: string | null;
  accuracyM: number | null;
  lastSeenAt: string;
  batteryPct: number | null;
  /** From the latest ping; null when only the punch is known. */
  locationEnabled: boolean | null;
}

/* ---------- Leave (Phase 2, BRD 9.2) ---------- */

/** Same values as the shared Phase 2 RequestStatus. */
export type LeaveRequestStatus = RequestStatus;
/** Which half of a single day is taken as leave. */
export type HalfDaySession = "FIRST_HALF" | "SECOND_HALF";

/** A leave attachment: an image (JPEG / PNG) in private storage, opened through a signed link. */
export interface LeaveAttachment {
  key: string;
  /** Shown name, e.g. "Attachment.jpg" (the server keeps no original file name). */
  fileName: string;
}

export interface LeaveRequest {
  id: string;
  userId: string;
  appliedAt: string;
  fromDate: string;
  toDate: string;
  /** Working days charged, after week-offs and holidays (0.5 for a half day). */
  days: number;
  halfDay: HalfDaySession | null;
  reason: string;
  attachment: LeaveAttachment | null;
  status: LeaveRequestStatus;
  approverId: string | null;
  decidedAt: string | null;
  remark: string | null;
}

/** One employee's leave for a year. balance = opening + credited - used + adjusted. */
export interface LeaveBalance {
  /** The balance record (adjustment history is looked up by it). */
  id: string;
  userId: string;
  leaveTypeId: string;
  year: number;
  opening: number;
  /** The yearly quota, given at the start of the year. */
  credited: number;
  used: number;
  adjusted: number;
  balance: number;
}

/** A manual change to a leave balance (+ adds days, - deducts). */
export interface LeaveAdjustment {
  id: string;
  userId: string;
  year: number;
  days: number;
  reason: string;
  adjustedByName: string | null;
  createdAt: string;
}

/**
 * When a leave application must carry a document (e.g. a medical certificate). The backend keeps one
 * number, requires_attachment_after_days: null = never, 0 = always, N = above N days.
 */
export type AttachmentRule = "NONE" | "REQUIRED_ABOVE_DAYS" | "ALWAYS";

export interface LeaveType {
  id: string;
  code: string;
  name: string;
  isPaid: boolean;
  yearlyQuota: number;
  carryForwardMax: number;
  allowHalfDay: boolean;
  attachmentRule: AttachmentRule;
  /** Only for REQUIRED_ABOVE_DAYS. */
  attachmentAfterDays: number | null;
  isActive: boolean;
}

/* ---------- Regularization (Phase 2) ---------- */

export type RegularizationType = "MISSED_CHECK_IN" | "MISSED_CHECK_OUT" | "WRONG_TIME";

export interface Regularization {
  id: string;
  userId: string;
  requestedAt: string;
  date: string;
  /** The day record (for the recorded times), when one exists. */
  attendanceDayId: string | null;
  type: RegularizationType;
  /** IST, HH:mm. */
  requestedIn: string | null;
  requestedOut: string | null;
  reason: string;
  status: RequestStatus;
  approverId: string | null;
  decidedAt: string | null;
  remark: string | null;
}

/* ---------- Face enrolment (Phase 3) ---------- */

/** PENDING = photos captured, waiting for approval (not used by the portal's own enrolment). */
export type FaceProfileStatus = "NOT_ENROLLED" | "PENDING" | "ENROLLED";
/** The 3 reference photos, in enrolment order. */
export type FacePose = "FRONT" | "LEFT" | "RIGHT";

export interface FaceProfile {
  userId: string;
  status: FaceProfileStatus;
  /** The profile existed and was reset (status is NOT_ENROLLED). */
  wasReset: boolean;
  enrolledAt: string | null;
  /** User id of whoever enrolled the face. */
  enrolledById: string | null;
  /** Last change (enrol, re-enrol or reset). */
  updatedAt: string | null;
  modelVersion: string | null;
}

/* ---------- HRMS sync (Phase 3, W21) ---------- */

/** Where the file came from: uploaded on this screen, pushed by the HR system, or the nightly inbox pickup. */
export type HrmsSyncSource = "UPLOAD" | "API" | "INBOX";
export type HrmsSyncStatus = "COMPLETED" | "FAILED";
export type HrmsRowResult = "CREATED" | "UPDATED" | "DEACTIVATED" | "REACTIVATED" | "UNCHANGED" | "ERROR";

export interface HrmsSyncCounts {
  totalRows: number;
  created: number;
  updated: number;
  deactivated: number;
  reactivated: number;
  unchanged: number;
  errors: number;
}

export interface HrmsSyncRow {
  row: number;
  employeeCode: string;
  result: HrmsRowResult;
  message: string | null;
}

export interface HrmsSyncRun {
  id: string;
  source: HrmsSyncSource;
  fileName: string;
  status: HrmsSyncStatus;
  startedAt: string;
  finishedAt: string | null;
  /** Name of the Super Admin the run acted as, when known (detail page only). */
  startedBy: string | null;
  actorId: string | null;
  counts: HrmsSyncCounts;
  error: string | null;
  /** Empty in the run list; filled on the detail page and after an upload. */
  rows: HrmsSyncRow[];
}

/* ---------- Analytics (Phase 3, W22) ---------- */

/** Percentages are null when there is nothing to count (no working days / no days attended). */
export interface AnalyticsTotals {
  employees: number;
  attendancePct: number | null;
  latePct: number | null;
  lateCount: number;
  blockedAttempts: number;
}

export interface AnalyticsMonth {
  /** YYYY-MM */
  month: string;
  attendancePct: number | null;
  latePct: number | null;
  lateCount: number;
  blockedAttempts: number;
}

export interface AnalyticsDepartment {
  /** null for people without a department. */
  departmentId: string | null;
  departmentName: string;
  employees: number;
  attendancePct: number | null;
  latePct: number | null;
  lateCount: number;
}

export interface AnalyticsOverview {
  /** YYYY-MM-DD */
  from: string;
  to: string;
  totals: AnalyticsTotals;
  months: AnalyticsMonth[];
  departments: AnalyticsDepartment[];
  /** Block reason codes (BlockReason, plus any newer ones such as FACE_MISMATCH). */
  blockedByReason: { reason: string; count: number }[];
}

/* ---------- Companies (Phase 3, W23) ---------- */

export interface Company {
  id: string;
  code: string;
  name: string;
  isDefault: boolean;
  isActive: boolean;
  /** null when the server didn't send a count. */
  people: number | null;
  createdAt: string;
}

/* ---------- Integrations: API keys (Phase 3) ---------- */

/** What an outside system may do with the key. */
export type ApiKeyScope = "payroll:read" | "hrms:write";
export type ApiKeyStatus = "ACTIVE" | "REVOKED";

export interface ApiKey {
  id: string;
  name: string;
  /** The start of the key, e.g. "wt_live_3f9a". The full key is only shown once, when created. */
  prefix: string;
  scopes: ApiKeyScope[];
  status: ApiKeyStatus;
  createdAt: string;
  lastUsedAt: string | null;
}

/* ---------- Integrations: webhooks (Phase 3) ---------- */

/** Events a webhook can subscribe to (BRD 10.3 INT-02). */
export type WebhookEvent = "punch.created" | "leave.approved" | "alert.created";
/** DELIVERED = a 2xx answer; FAILED = all 4 attempts failed; PENDING = still being tried. */
export type WebhookDeliveryStatus = "DELIVERED" | "FAILED" | "PENDING";

export interface Webhook {
  id: string;
  url: string;
  events: WebhookEvent[];
  isActive: boolean;
  createdAt: string;
  lastDelivery: { at: string; status: WebhookDeliveryStatus } | null;
  failures: number;
  pending: number;
}

/** One event sent (with its retries) to a webhook. */
export interface WebhookDelivery {
  id: string;
  event: WebhookEvent;
  status: WebhookDeliveryStatus;
  attempts: number;
  /** HTTP status of the last attempt; null = no answer. */
  httpStatus: number | null;
  error: string | null;
  deliveredAt: string | null;
  createdAt: string;
  payload: unknown;
}
