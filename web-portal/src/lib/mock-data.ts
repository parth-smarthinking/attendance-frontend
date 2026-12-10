/**
 * Demo data so every page renders before the backend exists.
 * Deterministic (seeded) so server and client renders match.
 * Replace with API calls (BRD section 7) when the backend is ready.
 */
import type {
  AttendanceDay,
  AttendanceStatus,
  AuditLog,
  BlockedAttempt,
  BlockReason,
  Department,
  Device,
  Holiday,
  Punch,
  Setting,
  Shift,
  Site,
  User,
} from "./types";

/** Fixed "today" for the demo (business timezone Asia/Kolkata). */
export const TODAY = "2026-12-08";

let seed = 42;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
}
const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)];
const between = (min: number, max: number) => Math.floor(min + rand() * (max - min + 1));

export const departments: Department[] = [
  { id: "d1", name: "Human Resources", code: "HR" },
  { id: "d2", name: "Operations", code: "OPS" },
  { id: "d3", name: "Sales", code: "SAL" },
  { id: "d4", name: "Finance", code: "FIN" },
  { id: "d5", name: "Warehouse", code: "WH" },
  { id: "d6", name: "Engineering", code: "ENG" },
];

export const sites: Site[] = [
  {
    id: "s1", code: "HO", name: "Head Office", address: "CG Road, Navrangpura, Ahmedabad 380009",
    geofenceType: "CIRCLE", center: { lat: 23.0225, lng: 72.5714 }, radiusM: 100, polygon: null,
    maxAccuracyM: null, allowedFrom: null, allowedTo: null, status: "ACTIVE", assignedUsers: 42,
  },
  {
    id: "s2", code: "PLT1", name: "Sanand Plant", address: "GIDC Phase 2, Sanand, Ahmedabad 382110",
    geofenceType: "POLYGON", center: { lat: 22.9926, lng: 72.3822 }, radiusM: null,
    polygon: [
      { lat: 22.9941, lng: 72.3801 }, { lat: 22.9944, lng: 72.3843 },
      { lat: 22.9911, lng: 72.3847 }, { lat: 22.9907, lng: 72.3805 },
    ],
    maxAccuracyM: 30, allowedFrom: "06:00", allowedTo: "23:00", status: "ACTIVE", assignedUsers: 31,
  },
  {
    id: "s3", code: "WH1", name: "Changodar Warehouse", address: "Changodar Industrial Estate, Ahmedabad 382213",
    geofenceType: "CIRCLE", center: { lat: 22.9289, lng: 72.4433 }, radiusM: 250, polygon: null,
    maxAccuracyM: 60, allowedFrom: null, allowedTo: null, status: "ACTIVE", assignedUsers: 17,
  },
  {
    id: "s4", code: "STR1", name: "SG Highway Store", address: "Iscon Cross Road, SG Highway, Ahmedabad 380015",
    geofenceType: "CIRCLE", center: { lat: 23.0300, lng: 72.5070 }, radiusM: 80, polygon: null,
    maxAccuracyM: null, allowedFrom: "09:00", allowedTo: "22:00", status: "ACTIVE", assignedUsers: 8,
  },
  {
    id: "s5", code: "GNR", name: "Gandhinagar Branch", address: "Sector 11, Gandhinagar 382011",
    geofenceType: "CIRCLE", center: { lat: 23.2156, lng: 72.6369 }, radiusM: 120, polygon: null,
    maxAccuracyM: null, allowedFrom: null, allowedTo: null, status: "INACTIVE", assignedUsers: 0,
  },
];

export const shifts: Shift[] = [
  { id: "sh1", name: "General", start: "09:30", end: "18:30", isNightShift: false, graceMin: 10, halfDayMin: 240, fullDayMin: 480, weekOffDays: [0], isActive: true, users: 58 },
  { id: "sh2", name: "Morning", start: "06:00", end: "14:00", isNightShift: false, graceMin: 10, halfDayMin: 240, fullDayMin: 450, weekOffDays: [0], isActive: true, users: 21 },
  { id: "sh3", name: "Evening", start: "14:00", end: "22:00", isNightShift: false, graceMin: 10, halfDayMin: 240, fullDayMin: 450, weekOffDays: [1], isActive: true, users: 12 },
  { id: "sh4", name: "Night", start: "22:00", end: "06:00", isNightShift: true, graceMin: 15, halfDayMin: 240, fullDayMin: 450, weekOffDays: [6], isActive: true, users: 7 },
  { id: "sh5", name: "Store Retail", start: "10:00", end: "21:00", isNightShift: false, graceMin: 5, halfDayMin: 300, fullDayMin: 540, weekOffDays: [3], isActive: false, users: 0 },
];

const FIRST = ["Aarav", "Priya", "Rohan", "Ananya", "Vivaan", "Diya", "Kabir", "Isha", "Arjun", "Meera", "Neel", "Kavya", "Dev", "Riya", "Yash", "Pooja", "Harsh", "Sneha", "Karan", "Nisha", "Aditya", "Tanvi", "Manav", "Hetal", "Jay", "Krupa", "Parth", "Bhavna", "Raj", "Foram"];
const LAST = ["Sharma", "Patel", "Mehta", "Shah", "Desai", "Joshi", "Trivedi", "Iyer", "Rao", "Parmar", "Chauhan", "Bhatt", "Nair", "Solanki", "Gupta"];
const DESIGNATIONS = ["Executive", "Senior Executive", "Supervisor", "Associate", "Technician", "Analyst", "Team Lead", "Store Associate"];

function buildUsers(): User[] {
  const list: User[] = [];
  const admins: Partial<User>[] = [
    { fullName: "Siddhi Kapoor", role: "SUPER_ADMIN", designation: "IT Head", departmentId: "d6" },
    { fullName: "Neha Vyas", role: "ADMIN", designation: "HR Manager", departmentId: "d1" },
    { fullName: "Mihir Thakkar", role: "MANAGER", designation: "Plant Manager", departmentId: "d2" },
    { fullName: "Ritu Agarwal", role: "MANAGER", designation: "Sales Manager", departmentId: "d3" },
  ];
  for (let i = 0; i < 36; i++) {
    const base = admins[i];
    const fullName = base?.fullName ?? `${FIRST[i % FIRST.length]} ${LAST[(i * 7) % LAST.length]}`;
    const siteId = i % 9 === 0 ? "s2" : pick(["s1", "s1", "s2", "s3", "s4"]);
    const role = base?.role ?? "EMPLOYEE";
    const slug = fullName.toLowerCase().replace(/\s+/g, ".");
    list.push({
      id: `u${i + 1}`,
      employeeCode: `EMP${String(i + 1).padStart(4, "0")}`,
      fullName,
      phone: `+9198${String(25000000 + i * 137291).slice(0, 8)}`,
      email: role === "EMPLOYEE" && i % 3 !== 0 ? null : `${slug}@worktrack.in`,
      role,
      status: i === 17 || i === 29 ? "INACTIVE" : "ACTIVE",
      departmentId: base?.departmentId ?? pick(departments).id,
      managerId: role === "EMPLOYEE" ? (siteId === "s4" ? "u4" : "u3") : null,
      designation: base?.designation ?? pick(DESIGNATIONS),
      dateOfJoining: `20${between(19, 26)}-${String(between(1, 12)).padStart(2, "0")}-${String(between(1, 28)).padStart(2, "0")}`,
      siteIds: siteId === "s1" && i % 4 === 0 ? ["s1", "s4"] : [siteId],
      primarySiteId: siteId,
      shiftId: siteId === "s2" ? pick(["sh2", "sh3", "sh4"]) : "sh1",
      deviceStatus: i === 5 || i === 22 ? "PENDING" : i === 30 ? "REVOKED" : i === 33 ? null : "APPROVED",
      isAttendanceTracked: role !== "SUPER_ADMIN",
      lastLoginAt: i === 33 ? null : `${TODAY}T0${between(3, 4)}:${String(between(0, 59)).padStart(2, "0")}:00Z`,
    });
  }
  return list;
}

export const users: User[] = buildUsers();

const MODELS: [string, "ANDROID" | "IOS", string][] = [
  ["Samsung Galaxy A54", "ANDROID", "14"], ["Redmi Note 13", "ANDROID", "14"], ["iPhone 14", "IOS", "18.1"],
  ["OnePlus Nord CE 3", "ANDROID", "15"], ["Vivo Y36", "ANDROID", "13"], ["iPhone 13", "IOS", "17.6"],
  ["Realme 11 Pro", "ANDROID", "14"], ["Moto G84", "ANDROID", "14"],
];

export const devices: Device[] = users
  .filter((u) => u.deviceStatus)
  .flatMap((u, i) => {
    const [model, platform, os] = MODELS[i % MODELS.length];
    const d: Device = {
      id: `dv${i + 1}`,
      userId: u.id,
      deviceUid: platform === "ANDROID" ? `a1f${(i * 99991).toString(16)}c2e9` : `6F2${(i * 77777).toString(16).toUpperCase()}-B1C4`,
      platform,
      model,
      osVersion: os,
      appVersion: i % 5 === 0 ? "1.0.2" : "1.1.0",
      isRooted: u.id === "u23",
      isEmulator: false,
      status: u.deviceStatus!,
      createdAt: u.deviceStatus === "PENDING" ? `${TODAY}T05:${10 + i}:00Z` : `2026-0${(i % 9) + 1}-1${i % 9}T06:00:00Z`,
      lastSeenAt: `${TODAY}T0${between(3, 9)}:${String(between(0, 59)).padStart(2, "0")}:00Z`,
      remark: u.deviceStatus === "REVOKED" ? "Phone replaced" : null,
    };
    // second-phone requests: user also has an older approved device
    if (u.deviceStatus === "PENDING" && u.id === "u6") {
      return [d, { ...d, id: `dv${i + 1}b`, model: "Samsung Galaxy M31", status: "APPROVED" as const, createdAt: "2025-11-02T06:00:00Z", deviceUid: "a1f88aa1c2e9" }];
    }
    return [d];
  });

/* ---------- attendance days + punches for the last 14 days ---------- */

function iso(date: string, hh: number, mm: number) {
  // IST → UTC
  const total = hh * 60 + mm - 330;
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCMinutes(total);
  return d.toISOString();
}

function addDays(date: string, n: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const holidays: Holiday[] = [
  { id: "h1", date: "2026-01-14", name: "Uttarayan", siteId: null, isOptional: false },
  { id: "h2", date: "2026-01-26", name: "Republic Day", siteId: null, isOptional: false },
  { id: "h3", date: "2026-03-04", name: "Holi", siteId: null, isOptional: false },
  { id: "h4", date: "2026-08-15", name: "Independence Day", siteId: null, isOptional: false },
  { id: "h5", date: "2026-10-02", name: "Gandhi Jayanti", siteId: null, isOptional: false },
  { id: "h6", date: "2026-10-20", name: "Dussehra", siteId: null, isOptional: false },
  { id: "h7", date: "2026-11-08", name: "Diwali", siteId: null, isOptional: false },
  { id: "h8", date: "2026-11-09", name: "Gujarati New Year", siteId: null, isOptional: false },
  { id: "h9", date: "2026-11-10", name: "Bhai Dooj", siteId: "s2", isOptional: true },
  { id: "h10", date: "2026-12-04", name: "Plant Foundation Day", siteId: "s2", isOptional: false },
  { id: "h11", date: "2026-12-25", name: "Christmas", siteId: null, isOptional: true },
  { id: "h12", date: "2027-01-14", name: "Uttarayan", siteId: null, isOptional: false },
];

const trackedUsers = users.filter((u) => u.isAttendanceTracked && u.status === "ACTIVE");

export const attendanceDays: AttendanceDay[] = [];
export const punches: Punch[] = [];

for (let back = 13; back >= 0; back--) {
  const date = addDays(TODAY, -back);
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  for (const u of trackedUsers) {
    const shift = shifts.find((s) => s.id === u.shiftId)!;
    const [sh, sm] = shift.start.split(":").map(Number);
    const id = `ad-${u.id}-${date}`;
    const holiday = holidays.find((h) => h.date === date && (!h.siteId || h.siteId === u.primarySiteId));
    const base: AttendanceDay = {
      id, userId: u.id, date, shiftId: shift.id, checkInAt: null, checkOutAt: null,
      checkInSiteId: null, checkOutSiteId: null, status: "ABSENT", workedMinutes: 0, lateMinutes: 0,
      earlyExitMinutes: 0, isAutoCheckout: false, isManuallyEdited: false, workedOnOffDay: false,
      checkInPunchId: null, checkOutPunchId: null,
    };
    if (holiday) { attendanceDays.push({ ...base, status: "HOLIDAY" }); continue; }
    if (shift.weekOffDays.includes(weekday)) { attendanceDays.push({ ...base, status: "WEEK_OFF" }); continue; }

    const r = rand();
    const isToday = back === 0;
    if (r < 0.07) { attendanceDays.push({ ...base, status: isToday ? "ABSENT" : "ABSENT" }); continue; }

    const late = r > 0.78 ? between(12, 48) : 0;
    const inMin = sh * 60 + sm - between(2, 25) + (late ? late + 25 : 0);
    const site = sites.find((s) => s.id === u.primarySiteId)!;
    const inId = `p-${id}-in`;
    const jitter = () => (rand() - 0.5) * 0.0008;
    const inPunch: Punch = {
      id: inId, userId: u.id, attendanceDayId: id, type: "CHECK_IN", source: "MOBILE",
      serverTime: iso(date, Math.floor(inMin / 60), inMin % 60),
      deviceTime: iso(date, Math.floor(inMin / 60), (inMin % 60) + (r > 0.95 ? 7 : 0)),
      siteId: site.id, location: { lat: site.center.lat + jitter(), lng: site.center.lng + jitter() },
      accuracyM: between(5, 38), distanceFromSiteM: between(4, (site.radiusM ?? 90) - 5),
      deviceId: devices.find((d) => d.userId === u.id && d.status === "APPROVED")?.id ?? null,
      timeMismatch: r > 0.95, review: r > 0.97 ? "SUSPICIOUS" : r > 0.6 ? "VERIFIED" : "NONE",
    };
    punches.push(inPunch);
    const day: AttendanceDay = {
      ...base, checkInAt: inPunch.serverTime, checkInSiteId: site.id, checkInPunchId: inId,
      lateMinutes: Math.max(0, inMin - (sh * 60 + sm)), status: "PRESENT",
    };
    const stillIn = isToday && r < 0.85;
    if (stillIn) {
      day.status = day.lateMinutes > shift.graceMin ? "LATE" : "PRESENT";
      attendanceDays.push(day);
      continue;
    }
    const missed = !isToday && r > 0.9 && r < 0.93;
    const worked = missed ? shift.fullDayMin : r < 0.12 ? between(250, 420) : between(shift.fullDayMin, shift.fullDayMin + 70);
    const outMin = inMin + worked;
    const outId = `p-${id}-out`;
    punches.push({
      ...inPunch, id: outId, type: "CHECK_OUT", source: missed ? "AUTO" : "MOBILE",
      serverTime: iso(date, Math.floor(outMin / 60) % 24, outMin % 60),
      deviceTime: missed ? null : iso(date, Math.floor(outMin / 60) % 24, outMin % 60),
      location: missed ? null : { lat: site.center.lat + jitter(), lng: site.center.lng + jitter() },
      accuracyM: missed ? null : between(5, 35), distanceFromSiteM: missed ? null : between(4, 70),
      deviceId: missed ? null : inPunch.deviceId, timeMismatch: false, review: "NONE",
    });
    day.checkOutAt = iso(date, Math.floor(outMin / 60) % 24, outMin % 60);
    day.checkOutSiteId = site.id;
    day.checkOutPunchId = outId;
    day.workedMinutes = worked;
    day.isAutoCheckout = missed;
    day.earlyExitMinutes = Math.max(0, shift.fullDayMin - worked);
    let status: AttendanceStatus = "PRESENT";
    if (missed) status = "MISSED_CHECKOUT";
    else if (worked < shift.halfDayMin) status = "ABSENT";
    else if (worked < shift.fullDayMin) status = "HALF_DAY";
    else if (day.lateMinutes > shift.graceMin) status = "LATE";
    day.status = status;
    day.isManuallyEdited = r > 0.4 && r < 0.42;
    attendanceDays.push(day);
  }
}

const REASONS: BlockReason[] = [
  "OUTSIDE_GEOFENCE", "OUTSIDE_GEOFENCE", "OUTSIDE_GEOFENCE", "LOW_ACCURACY", "LOW_ACCURACY",
  "MOCK_LOCATION", "LOCATION_OFF", "PERMISSION_DENIED", "DEVICE_NOT_APPROVED", "STALE_LOCATION",
  "OUTSIDE_SHIFT_WINDOW", "ALREADY_CHECKED_IN", "DEVICE_COMPROMISED", "SELFIE_INVALID",
];

export const blockedAttempts: BlockedAttempt[] = Array.from({ length: 48 }, (_, i) => {
  const u = trackedUsers[(i * 5) % trackedUsers.length];
  const reason = REASONS[i % REASONS.length];
  const site = sites.find((s) => s.id === u.primarySiteId)!;
  const date = addDays(TODAY, -Math.floor(i / 5));
  const client = reason === "LOCATION_OFF" || reason === "PERMISSION_DENIED";
  const dist = reason === "OUTSIDE_GEOFENCE" ? between(140, 2400) : between(10, 90);
  const dev = devices.find((d) => d.userId === u.id);
  return {
    id: `ba${i + 1}`,
    userId: u.id,
    attemptType: i % 4 === 3 ? "CHECK_OUT" : "CHECK_IN",
    reason,
    serverTime: iso(date, between(8, 10), between(0, 59)),
    location: client ? null : { lat: site.center.lat + dist / 111000, lng: site.center.lng + 0.0004 },
    accuracyM: client ? null : reason === "LOW_ACCURACY" ? between(70, 180) : between(6, 40),
    nearestSiteId: client ? null : site.id,
    distanceFromSiteM: client ? null : dist,
    deviceUid: dev?.deviceUid ?? "unknown",
    deviceModel: reason === "DEVICE_NOT_APPROVED" ? "Samsung Galaxy S23" : dev?.model ?? "Unknown",
    isMocked: reason === "MOCK_LOCATION",
    isRooted: reason === "DEVICE_COMPROMISED",
    source: client ? "CLIENT" : "SERVER",
    details: client
      ? { event: reason, os: dev?.osVersion, app_version: "1.1.0" }
      : { provider: reason === "MOCK_LOCATION" ? "gps (mock)" : "fused", fix_age_s: reason === "STALE_LOCATION" ? 94 : 3 },
  };
});

export const auditLogs: AuditLog[] = [
  { id: 5410, createdAt: `${TODAY}T05:42:10Z`, actorId: "u2", action: "EDIT_ATTENDANCE", entityType: "attendance_day", entityId: `ad-u12-2026-12-07`, entityLabel: "EMP0012 · 07 Dec", reason: "Forgot to check out — confirmed by supervisor", ipAddress: "10.0.4.21", before: { check_out_at: null, status: "MISSED_CHECKOUT" }, after: { check_out_at: "2026-12-07T12:58:00Z", status: "PRESENT" } },
  { id: 5409, createdAt: `${TODAY}T05:30:02Z`, actorId: "u2", action: "APPROVE_DEVICE", entityType: "device", entityId: "dv14", entityLabel: "Redmi Note 13 · EMP0015", reason: "New phone, old one damaged", ipAddress: "10.0.4.21", before: { status: "PENDING" }, after: { status: "APPROVED" } },
  { id: 5408, createdAt: `${TODAY}T04:55:23Z`, actorId: "u2", action: "LOGIN", entityType: "user", entityId: "u2", entityLabel: "Neha Vyas", reason: null, ipAddress: "10.0.4.21", before: null, after: null },
  { id: 5407, createdAt: `${TODAY}T04:12:40Z`, actorId: null, action: "LOGIN_FAILED", entityType: "user", entityId: "unknown", entityLabel: "admin@worktrack.in", reason: "Wrong password", ipAddress: "49.36.88.10", before: null, after: null },
  { id: 5406, createdAt: "2026-12-07T11:20:00Z", actorId: "u1", action: "UPDATE", entityType: "setting", entityId: "max_accuracy_m", entityLabel: "max_accuracy_m", reason: null, ipAddress: "10.0.4.8", before: { value: 40 }, after: { value: 50 } },
  { id: 5405, createdAt: "2026-12-07T10:02:11Z", actorId: "u2", action: "CREATE", entityType: "site", entityId: "s4", entityLabel: "SG Highway Store", reason: null, ipAddress: "10.0.4.21", before: null, after: { code: "STR1", geofence_type: "CIRCLE", radius_m: 80 } },
  { id: 5404, createdAt: "2026-12-07T09:45:51Z", actorId: "u2", action: "UPDATE", entityType: "user", entityId: "u18", entityLabel: "EMP0018", reason: null, ipAddress: "10.0.4.21", before: { status: "ACTIVE" }, after: { status: "INACTIVE" } },
  { id: 5403, createdAt: "2026-12-07T08:30:00Z", actorId: "u2", action: "CREATE", entityType: "holiday", entityId: "h11", entityLabel: "Christmas", reason: null, ipAddress: "10.0.4.21", before: null, after: { holiday_date: "2026-12-25", is_optional: true } },
  { id: 5402, createdAt: "2026-12-06T12:14:09Z", actorId: "u2", action: "REVOKE_DEVICE", entityType: "device", entityId: "dv27", entityLabel: "Vivo Y36 · EMP0031", reason: "Phone replaced", ipAddress: "10.0.4.21", before: { status: "APPROVED" }, after: { status: "REVOKED" } },
  { id: 5401, createdAt: "2026-12-06T07:02:44Z", actorId: "u3", action: "LOGIN", entityType: "user", entityId: "u3", entityLabel: "Mihir Thakkar", reason: null, ipAddress: "10.0.5.14", before: null, after: null },
  { id: 5400, createdAt: "2026-12-05T13:40:18Z", actorId: "u2", action: "UPDATE", entityType: "shift", entityId: "sh1", entityLabel: "General", reason: null, ipAddress: "10.0.4.21", before: { grace_min: 15 }, after: { grace_min: 10 } },
  { id: 5399, createdAt: "2026-12-05T06:00:31Z", actorId: "u2", action: "IMPORT_USERS", entityType: "user", entityId: "bulk", entityLabel: "users_dec.csv", reason: null, ipAddress: "10.0.4.21", before: null, after: { created: 12, updated: 3, errors: 2 } },
  { id: 5398, createdAt: "2026-12-04T09:12:00Z", actorId: "u2", action: "EDIT_ATTENDANCE", entityType: "attendance_day", entityId: "ad-u9-2026-12-03", entityLabel: "EMP0009 · 03 Dec", reason: "Site visit approved by manager", ipAddress: "10.0.4.21", before: { status: "ABSENT" }, after: { status: "PRESENT" } },
  { id: 5397, createdAt: "2026-12-03T05:00:00Z", actorId: "u1", action: "DELETE", entityType: "holiday", entityId: "h0", entityLabel: "Test holiday", reason: null, ipAddress: "10.0.4.8", before: { holiday_date: "2026-12-03" }, after: null },
];

export const settings: Setting[] = [
  { key: "max_accuracy_m", value: 50, unit: "m", group: "Location", description: "Worst GPS accuracy accepted (site can override)" },
  { key: "max_location_age_s", value: 30, unit: "s", group: "Location", description: "Oldest accepted GPS fix" },
  { key: "default_radius_m", value: 100, unit: "m", group: "Location", description: "Default circle radius for new sites" },
  { key: "strict_accuracy_buffer", value: false, group: "Location", description: "Require accuracy circle fully inside fence" },
  { key: "early_checkin_min", value: 60, unit: "min", group: "Attendance", description: "Minutes before shift start check-in opens" },
  { key: "auto_checkout_after_min", value: 120, unit: "min", group: "Attendance", description: "Minutes after shift end to auto check-out" },
  { key: "phone_time_diff_flag_min", value: 5, unit: "min", group: "Attendance", description: "Flag punch when phone clock differs by more" },
  { key: "selfie_retention_days", value: 90, unit: "days", group: "Selfie", description: "Days before selfies are deleted" },
  { key: "auto_approve_first_device", value: true, group: "Devices", description: "First device of a new user is approved automatically" },
  { key: "otp_expiry_s", value: 300, unit: "s", group: "Security", description: "OTP validity" },
  { key: "otp_max_attempts", value: 3, group: "Security", description: "Wrong OTP tries before lock" },
  { key: "timezone", value: "Asia/Kolkata", group: "General", description: "Business timezone for dates and reports" },
];

/* ---------- lookup helpers ---------- */
export const userById = (id: string | null | undefined) => users.find((u) => u.id === id);
export const siteById = (id: string | null | undefined) => sites.find((s) => s.id === id);
export const shiftById = (id: string | null | undefined) => shifts.find((s) => s.id === id);
export const deptById = (id: string | null | undefined) => departments.find((d) => d.id === id);
export const deviceById = (id: string | null | undefined) => devices.find((d) => d.id === id);
export const punchById = (id: string | null | undefined) => punches.find((p) => p.id === id);
export const todayDays = () => attendanceDays.filter((d) => d.date === TODAY);
