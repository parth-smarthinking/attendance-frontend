"use client";

/**
 * Mock of the employee endpoints (BRD 7.2 and 7.3) so the /me pages work before the backend
 * exists. Every function returns the same payload types as the real API (lib/api/me.ts),
 * and punches run the server validation order from BRD 5.1. State lives in localStorage.
 */

import type {
  CheckInResponse,
  CheckOutResponse,
  ClientEventRequest,
  DayDetailResponse,
  ErrorCode,
  MeSiteGeofence,
  MeTodayResponse,
  MonthAttendanceResponse,
  MonthDayRow,
  MonthSummary,
  MyPunch,
  OtpSendResponse,
  OtpVerifyRequest,
  OtpVerifyResponse,
  ProfileResponse,
  PunchBlockedDetails,
  PunchForm,
} from "@/lib/api";
import { ApiError } from "@/lib/api/client";
import { nearestFence } from "@/lib/geo";
import { attendanceDays, deptById, holidays, shiftById, sites, userById, users } from "@/lib/mock-data";
import type { AttendanceStatus, PunchType, User } from "@/lib/types";

import { demoStore, describeBrowser, fmtHm, getDeviceUid, hmToMin, minToHm, minutesIst, sessionStore, todayIst } from "./store";

export const DEMO_OTP = "123456";

export { ApiError };

const wait = (ms = 450) => new Promise((r) => setTimeout(r, ms + Math.random() * 250));
const load = <T,>(key: string, fallback: T): T => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "") as T;
  } catch {
    return fallback;
  }
};
const save = (key: string, v: unknown) => localStorage.setItem(key, JSON.stringify(v));

/** Employees who can sign in on the employee pages: active and attendance-tracked. */
const employees = () => users.filter((u) => u.status === "ACTIVE" && u.isAttendanceTracked);
/** The number shown in the demo hint: a Head Office employee on the General shift. */
export const DEMO_PHONE =
  (employees().find((u) => u.role === "EMPLOYEE" && u.primarySiteId === "s1" && u.shiftId === "sh1") ?? employees()[0]).phone;

function currentUser(): User {
  const s = sessionStore.get();
  const u = s && userById(s.userId);
  if (!u) {
    // Signed in with the real backend, but these pages still read demo data that doesn't know this user.
    throw new ApiError(
      s ? "NOT_FOUND" : "UNAUTHORIZED",
      s
        ? "You're signed in, but this page isn't connected to the backend yet, so your attendance can't be shown. Turn demo mode back on (NEXT_PUBLIC_USE_MOCK_API=true) to try the pages with demo data."
        : "Your session has ended. Please sign in again.",
    );
  }
  return u;
}

/* ============================ auth (M2, M3) ============================ */

interface OtpState {
  sends: number[];
  wrong: number;
  lockedUntil: number | null;
}
const otpKey = (phone: string) => `wt.mock.otp.${phone}`;

/** AUTH-03: max 3 sends per 15 minutes, 60 s resend timer. AUTH-04: same answer for unknown numbers. */
export async function sendOtp(phone: string): Promise<OtpSendResponse> {
  await wait();
  const now = Date.now();
  const st = load<OtpState>(otpKey(phone), { sends: [], wrong: 0, lockedUntil: null });
  if (st.lockedUntil && st.lockedUntil > now) {
    throw new ApiError("OTP_LOCKED", "Too many wrong codes. Try again after 15 minutes.", { retry_at: st.lockedUntil });
  }
  st.sends = st.sends.filter((t) => now - t < 15 * 60_000);
  if (st.sends.length >= 3) {
    throw new ApiError("RATE_LIMITED", "You've requested 3 codes in 15 minutes. Please wait and try again.");
  }
  st.sends.push(now);
  save(otpKey(phone), st);
  return { expires_in: 300, resend_after: 60 };
}

/** AUTH-02: 3 wrong tries lock the number for 15 minutes. */
export async function verifyOtp(req: OtpVerifyRequest): Promise<OtpVerifyResponse> {
  await wait(650);
  const now = Date.now();
  const st = load<OtpState>(otpKey(req.phone), { sends: [], wrong: 0, lockedUntil: null });
  if (st.lockedUntil && st.lockedUntil > now) {
    throw new ApiError("OTP_LOCKED", "Too many wrong codes. Try again after 15 minutes.");
  }
  const user = employees().find((u) => u.phone === req.phone);
  if (!user || req.otp !== DEMO_OTP) {
    st.wrong += 1;
    if (st.wrong >= 3) {
      st.lockedUntil = now + 15 * 60_000;
      st.wrong = 0;
      save(otpKey(req.phone), st);
      throw new ApiError("OTP_LOCKED", "Too many wrong codes. This number is locked for 15 minutes.");
    }
    save(otpKey(req.phone), st);
    const left = 3 - st.wrong;
    throw new ApiError("OTP_INVALID", `Incorrect code. ${left} attempt${left === 1 ? "" : "s"} left.`, { attempts_left: left });
  }
  localStorage.removeItem(otpKey(req.phone));
  return {
    access_token: `mock-access-${crypto.randomUUID()}`,
    refresh_token: `mock-refresh-${crypto.randomUUID()}`,
    expires_in: 900,
    user: { id: user.id, full_name: user.fullName, employee_code: user.employeeCode, role: user.role },
    // DEV-03: first device auto-approved when the setting is on; the demo panel can force PENDING.
    device_status: demoStore.get().device,
  };
}

export async function logout(): Promise<void> {
  await wait(250);
}

/* ============================ today (M6) ============================ */

interface TodayRecord {
  date: string;
  checkInAt: string | null;
  checkOutAt: string | null;
  siteId: string | null;
  checkOutSiteId: string | null;
  lateMinutes: number;
  workedMinutes: number;
  status: AttendanceStatus | null;
  punches: (MyPunch & { idempotency_key: string })[];
}

const todayKey = (userId: string) => `wt.mock.today.${userId}`;
function loadToday(userId: string): TodayRecord {
  const date = todayIst();
  const rec = load<TodayRecord | null>(todayKey(userId), null);
  if (rec && rec.date === date) return rec;
  return { date, checkInAt: null, checkOutAt: null, siteId: null, checkOutSiteId: null, lateMinutes: 0, workedMinutes: 0, status: null, punches: [] };
}

/** Demo control: forget today's punches for the signed-in user. */
export function resetToday() {
  const s = sessionStore.get();
  if (s) localStorage.removeItem(todayKey(s.userId));
}

function userSites(u: User): MeSiteGeofence[] {
  return u.siteIds
    .map((id) => sites.find((s) => s.id === id))
    .filter((s) => s && s.status === "ACTIVE")
    .map((s) => ({
      id: s!.id,
      name: s!.name,
      geofence_type: s!.geofenceType,
      center: s!.center,
      radius_m: s!.radiusM,
      polygon: s!.polygon,
      max_accuracy_m: s!.maxAccuracyM,
    }));
}

const holidayFor = (u: User, date: string) => holidays.find((h) => h.date === date && (!h.siteId || h.siteId === u.primarySiteId));
const weekday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();

export async function getToday(): Promise<MeTodayResponse> {
  await wait(300);
  const u = currentUser();
  const shift = shiftById(u.shiftId)!;
  const rec = loadToday(u.id);
  const holiday = holidayFor(u, rec.date);
  const isWeekOff = shift.weekOffDays.includes(weekday(rec.date));
  const state = rec.checkOutAt ? "CHECKED_OUT" : rec.checkInAt ? "CHECKED_IN" : holiday ? "HOLIDAY" : isWeekOff ? "WEEK_OFF" : "NOT_CHECKED_IN";
  return {
    date: rec.date,
    shift: { name: shift.name, start: shift.start, end: shift.end, grace_min: shift.graceMin, early_checkin_min: 60 },
    is_week_off: isWeekOff,
    holiday: holiday ? { name: holiday.name } : null,
    state,
    check_in_at: rec.checkInAt,
    check_out_at: rec.checkOutAt,
    check_in_site: rec.siteId ? { id: rec.siteId, name: sites.find((s) => s.id === rec.siteId)!.name } : null,
    status: rec.status,
    late_minutes: rec.lateMinutes,
    worked_minutes: rec.workedMinutes,
    sites: userSites(u),
    limits: { max_accuracy_m: 50, max_location_age_s: 30 },
    device_status: demoStore.get().device,
  };
}

/* ============================ punch (M7) ============================ */

function blocked(code: ErrorCode, message: string, details: PunchBlockedDetails & { [key: string]: unknown } = {}): never {
  throw new ApiError(code, message, details);
}

/** BRD 5.1 validation order, then save the punch and recalculate the day's status. */
export async function punch(type: PunchType, form: PunchForm): Promise<CheckInResponse | CheckOutResponse> {
  await wait(900);
  const u = currentUser();
  const demo = demoStore.get();
  const rec = loadToday(u.id);
  const now = new Date();

  // ATT-08: a repeat of the same idempotency key returns the first result.
  const repeat = rec.punches.find((p) => p.idempotency_key === form.idempotency_key);
  if (repeat) return toPunchResponse(u, rec, repeat.punch_type);

  if (demo.device !== "APPROVED") blocked("DEVICE_NOT_APPROVED", "This device is not approved yet. Ask your admin to approve it.");
  if (form.is_rooted) blocked("DEVICE_COMPROMISED", "Attendance can't be marked from this device.");
  if (form.is_mocked) blocked("MOCK_LOCATION", "A fake-location app was detected. Turn it off and try again.");

  const ageS = (now.getTime() - new Date(form.location_time).getTime()) / 1000;
  if (ageS > 30) blocked("STALE_LOCATION", "Your location is out of date. Please try again.");

  const fences = userSites(u);
  const near = nearestFence({ lat: form.latitude, lng: form.longitude }, fences);
  const limit = near?.fence.max_accuracy_m ?? 50;
  if (form.accuracy_m > limit) {
    blocked("LOW_ACCURACY", `Your GPS signal is too weak (±${Math.round(form.accuracy_m)} m, needs ±${limit} m or better).`, {
      accuracy_m: Math.round(form.accuracy_m),
      max_accuracy_m: limit,
    });
  }
  if (!near || near.outsideM > 0) {
    const d = Math.round(near?.outsideM ?? 0);
    blocked("OUTSIDE_GEOFENCE", near ? `You are ${d} m away from ${near.fence.name}.` : "You have no active site assigned.", {
      nearest_site: near?.fence.name,
      distance_m: d,
    });
  }

  const shift = shiftById(u.shiftId)!;
  const nowMin = minutesIst(now);
  const start = hmToMin(shift.start);
  if (type === "CHECK_IN" && demo.enforceShiftWindow && !shift.isNightShift) {
    const opens = start - 60;
    if (nowMin < opens || nowMin > hmToMin(shift.end)) {
      blocked("OUTSIDE_SHIFT_WINDOW", `Check-in for your ${shift.name} shift is open from ${fmtHm(minToHm(opens))} to ${fmtHm(shift.end)}.`, {
        opens_at: minToHm(opens),
      });
    }
  }

  if (type === "CHECK_IN" && rec.checkInAt) blocked("ALREADY_CHECKED_IN", "You have already checked in today.");
  if (type === "CHECK_OUT" && (!rec.checkInAt || rec.checkOutAt)) blocked("NOT_CHECKED_IN", "You haven't checked in today, so there is nothing to check out of.");
  if (!form.selfie || form.selfie.size === 0) blocked("SELFIE_REQUIRED", "A selfie is required.");
  if (form.selfie.size > 2 * 1024 * 1024 || !/image\/(jpeg|png)/.test(form.selfie.type)) blocked("SELFIE_INVALID", "The selfie could not be read. Please retake it.");

  const serverTime = now.toISOString();
  const selfieUrl = await blobToDataUrl(form.selfie);
  const punchRow: TodayRecord["punches"][number] = {
    id: `p-${crypto.randomUUID().slice(0, 8)}`,
    idempotency_key: form.idempotency_key,
    punch_type: type,
    source: "MOBILE",
    server_time: serverTime,
    site: { id: near.fence.id, name: near.fence.name },
    distance_from_site_m: Math.round(near.centreM * 10) / 10,
    accuracy_m: Math.round(form.accuracy_m),
    selfie_url: selfieUrl,
  };
  rec.punches.push(punchRow);

  if (type === "CHECK_IN") {
    rec.checkInAt = serverTime;
    rec.siteId = near.fence.id;
    rec.lateMinutes = Math.max(0, nowMin - start);
    rec.status = rec.lateMinutes > shift.graceMin ? "LATE" : "PRESENT";
  } else {
    rec.checkOutAt = serverTime;
    rec.checkOutSiteId = near.fence.id;
    rec.workedMinutes = Math.max(0, Math.round((now.getTime() - new Date(rec.checkInAt!).getTime()) / 60_000));
    rec.status = dayStatus(rec.workedMinutes, rec.lateMinutes, shift);
  }
  save(todayKey(u.id), rec);
  return toPunchResponse(u, rec, type);
}

function toPunchResponse(u: User, rec: TodayRecord, type: PunchType): CheckInResponse | CheckOutResponse {
  const p = [...rec.punches].reverse().find((x) => x.punch_type === type)!;
  const base = {
    punch_id: p.id,
    server_time: p.server_time,
    site: { id: p.site!.id, name: p.site!.name },
    distance_from_site_m: p.distance_from_site_m ?? 0,
    status: rec.status ?? "PRESENT",
    late_minutes: rec.lateMinutes,
  };
  return type === "CHECK_IN" ? { ...base, punch_type: "CHECK_IN" } : { ...base, punch_type: "CHECK_OUT", worked_minutes: rec.workedMinutes };
}

/** BRD 5.3 (simplified): half day / absent by worked minutes, then late. */
function dayStatus(worked: number, late: number, shift: { halfDayMin: number; fullDayMin: number; graceMin: number }): AttendanceStatus {
  if (worked < shift.halfDayMin) return "ABSENT";
  if (worked < shift.fullDayMin) return "HALF_DAY";
  return late > shift.graceMin ? "LATE" : "PRESENT";
}

function blobToDataUrl(b: Blob) {
  return new Promise<string>((resolve) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.readAsDataURL(b);
  });
}

/** LOCATION_OFF / PERMISSION_DENIED reported by the client (BRD 5.1 note, LOC-11). */
export async function clientEvent(ev: ClientEventRequest): Promise<void> {
  const log = load<(ClientEventRequest & { user_id: string; device_uid: string })[]>("wt.mock.client-events", []);
  const s = sessionStore.get();
  log.push({ ...ev, user_id: s?.userId ?? "", device_uid: getDeviceUid() });
  save("wt.mock.client-events", log.slice(-50));
  await wait(150);
}

/* ============================ history (M8) ============================ */

function hash(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}

/** IST wall-clock → ISO UTC */
function istIso(date: string, min: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCMinutes(min - 330);
  return d.toISOString();
}

function pastRow(u: User, date: string): MonthDayRow & { siteId: string | null; earlyExit: number; edited: boolean } {
  const shift = shiftById(u.shiftId)!;
  const holiday = holidayFor(u, date);
  const base = {
    date, status: null as AttendanceStatus | null, check_in_at: null as string | null, check_out_at: null as string | null,
    worked_minutes: 0, late_minutes: 0, is_auto_checkout: false, holiday_name: holiday?.name ?? null,
    siteId: null as string | null, earlyExit: 0, edited: false,
  };
  if (date < u.dateOfJoining) return base;

  const known = attendanceDays.find((d) => d.userId === u.id && d.date === date);
  if (known) {
    // The shared demo data ends on its own "today"; a past day still open counts as a missed checkout.
    if (known.checkInAt && !known.checkOutAt) {
      return {
        ...base, status: "MISSED_CHECKOUT", check_in_at: known.checkInAt, check_out_at: null, worked_minutes: 0,
        late_minutes: known.lateMinutes, is_auto_checkout: true, siteId: known.checkInSiteId, earlyExit: 0, edited: false,
      };
    }
    return {
      ...base, status: known.status, check_in_at: known.checkInAt, check_out_at: known.checkOutAt,
      worked_minutes: known.workedMinutes, late_minutes: known.lateMinutes, is_auto_checkout: known.isAutoCheckout,
      siteId: known.checkInSiteId, earlyExit: known.earlyExitMinutes, edited: known.isManuallyEdited,
    };
  }
  if (holiday) return { ...base, status: "HOLIDAY" };
  if (shift.weekOffDays.includes(weekday(date))) return { ...base, status: "WEEK_OFF" };

  const r = hash(`${u.id}:${date}`);
  if (r < 0.06) return { ...base, status: "ABSENT" };
  const start = hmToMin(shift.start);
  const late = r > 0.8 ? 12 + Math.round(hash(`${date}:late`) * 30) : 0;
  const inMin = start - 3 - Math.round(hash(`${date}:in`) * 18) + (late ? late + 20 : 0);
  const missed = r > 0.94;
  const worked = missed ? shift.fullDayMin : r < 0.11 ? 260 + Math.round(hash(`${date}:w`) * 150) : shift.fullDayMin + Math.round(hash(`${date}:x`) * 60);
  const lateMin = Math.max(0, inMin - start);
  const status: AttendanceStatus = missed ? "MISSED_CHECKOUT" : worked < shift.halfDayMin ? "ABSENT" : worked < shift.fullDayMin ? "HALF_DAY" : lateMin > shift.graceMin ? "LATE" : "PRESENT";
  return {
    ...base, status, check_in_at: istIso(date, inMin), check_out_at: istIso(date, inMin + worked),
    worked_minutes: worked, late_minutes: lateMin, is_auto_checkout: missed, siteId: u.primarySiteId,
    earlyExit: Math.max(0, shift.fullDayMin - worked),
  };
}

function todayRow(u: User): ReturnType<typeof pastRow> {
  const rec = loadToday(u.id);
  const base = pastRow(u, rec.date);
  if (!rec.checkInAt) return { ...base, status: base.status === "HOLIDAY" || base.status === "WEEK_OFF" ? base.status : null, check_in_at: null, check_out_at: null, worked_minutes: 0, late_minutes: 0, is_auto_checkout: false, siteId: null };
  return {
    ...base, status: rec.status, check_in_at: rec.checkInAt, check_out_at: rec.checkOutAt,
    worked_minutes: rec.workedMinutes, late_minutes: rec.lateMinutes, is_auto_checkout: false, siteId: rec.siteId, earlyExit: 0, edited: false,
  };
}

function rowFor(u: User, date: string) {
  const today = todayIst();
  if (date > today) return { ...pastRow(u, date), status: null, check_in_at: null, check_out_at: null, worked_minutes: 0, late_minutes: 0, is_auto_checkout: false };
  return date === today ? todayRow(u) : pastRow(u, date);
}

const toMonthRow = (r: ReturnType<typeof pastRow>): MonthDayRow => ({
  date: r.date, status: r.status, check_in_at: r.check_in_at, check_out_at: r.check_out_at, worked_minutes: r.worked_minutes,
  late_minutes: r.late_minutes, is_auto_checkout: r.is_auto_checkout, holiday_name: r.holiday_name,
});

export async function getMonth(month: string): Promise<MonthAttendanceResponse> {
  await wait(350);
  const u = currentUser();
  const [y, m] = month.split("-").map(Number);
  const daysIn = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const days: MonthDayRow[] = [];
  const summary: MonthSummary = { present: 0, late: 0, half_day: 0, absent: 0, missed_checkout: 0, week_off: 0, holiday: 0, total_worked_minutes: 0 };
  const keyOf: Record<AttendanceStatus, keyof MonthSummary> = {
    PRESENT: "present", LATE: "late", HALF_DAY: "half_day", ABSENT: "absent",
    MISSED_CHECKOUT: "missed_checkout", WEEK_OFF: "week_off", HOLIDAY: "holiday",
  };
  for (let d = 1; d <= daysIn; d++) {
    const date = `${month}-${String(d).padStart(2, "0")}`;
    const row = toMonthRow(rowFor(u, date));
    days.push(row);
    if (row.status) summary[keyOf[row.status]] += 1;
    summary.total_worked_minutes += row.worked_minutes;
  }
  return { month, days, summary };
}

export async function getDay(date: string): Promise<DayDetailResponse> {
  await wait(250);
  const u = currentUser();
  const shift = shiftById(u.shiftId)!;
  const full = rowFor(u, date);
  const { siteId, earlyExit, edited } = full;
  const row = toMonthRow(full);
  const site = sites.find((s) => s.id === siteId) ?? null;
  let punches: MyPunch[] = [];
  if (date === todayIst()) {
    punches = loadToday(u.id).punches.map((p) => ({
      id: p.id, punch_type: p.punch_type, source: p.source, server_time: p.server_time, site: p.site,
      distance_from_site_m: p.distance_from_site_m, accuracy_m: p.accuracy_m, selfie_url: p.selfie_url,
    }));
  } else if (row.check_in_at && site) {
    const mk = (type: PunchType, at: string, auto: boolean): MyPunch => ({
      id: `${date}-${type}`, punch_type: type, source: auto ? "AUTO" : "MOBILE", server_time: at,
      site: auto ? null : { id: site.id, name: site.name },
      distance_from_site_m: auto ? null : 8 + Math.round(hash(`${date}${type}`) * 60),
      accuracy_m: auto ? null : 6 + Math.round(hash(`${type}${date}`) * 25), selfie_url: null,
    });
    punches = [mk("CHECK_IN", row.check_in_at, false)];
    if (row.check_out_at) punches.push(mk("CHECK_OUT", row.check_out_at, row.is_auto_checkout));
  }
  return {
    ...row,
    shift: { name: shift.name, start: shift.start, end: shift.end },
    site: site ? { id: site.id, name: site.name } : null,
    early_exit_minutes: earlyExit,
    is_manually_edited: edited,
    punches,
  };
}

/* ============================ profile (M9) ============================ */

export async function getProfile(): Promise<ProfileResponse> {
  await wait(300);
  const u = currentUser();
  const shift = shiftById(u.shiftId);
  const dept = deptById(u.departmentId);
  const manager = userById(u.managerId);
  return {
    id: u.id,
    full_name: u.fullName,
    employee_code: u.employeeCode,
    phone: u.phone,
    email: u.email,
    designation: u.designation,
    department: dept ? { id: dept.id, name: dept.name } : null,
    manager: manager ? { id: manager.id, full_name: manager.fullName } : null,
    photo_url: null,
    date_of_joining: u.dateOfJoining,
    shift: shift ? { name: shift.name, start: shift.start, end: shift.end, week_off_days: shift.weekOffDays } : null,
    sites: u.siteIds.map((id) => ({ id, name: sites.find((s) => s.id === id)?.name ?? id, is_primary: id === u.primarySiteId })),
    device: { device_uid: getDeviceUid(), model: describeBrowser().label, platform: "WEB", status: demoStore.get().device },
  };
}
