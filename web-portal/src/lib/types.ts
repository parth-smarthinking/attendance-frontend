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

/* ---------- Leave (Phase 2) ---------- */

export type LeaveRequestStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";
/** Which half of a single day is taken as leave. */
export type HalfDaySession = "FIRST_HALF" | "SECOND_HALF";

export interface LeaveAttachment {
  key: string;
  fileName: string;
  sizeBytes: number;
  mimeType: string;
}

export interface LeaveRequest {
  id: string;
  userId: string;
  leaveTypeId: string;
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
