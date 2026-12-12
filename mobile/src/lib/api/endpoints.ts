import { getDeviceInfo } from '@/lib/device/integrity';
import type {
  ClientEvent,
  DataResponse,
  DayDetail,
  Holiday,
  HalfDayPart,
  LeaveBalance,
  LeaveRequest,
  LeaveType,
  Me,
  MobileConfig,
  MonthAttendance,
  NoticePage,
  OtpSendResponse,
  OtpVerifyResponse,
  PageResponse,
  Ping,
  Profile,
  PunchFix,
  PunchResult,
  PunchType,
  RegType,
  Regularization,
  SyncResultItem,
  Today,
  TravelRequest,
  NewTravelDestination,
  TravelSite,
  IssueCategory,
  IssueReport,
} from '@/types/api';

import { api } from './client';

/** A file picked on the phone, sent as one multipart part. */
export type UploadFile = { uri: string; name: string; type: string };

/** React Native's FormData takes { uri, name, type } objects for files. */
function appendFile(form: FormData, field: string, file: UploadFile) {
  form.append(field, file as unknown as Blob);
}

const multipart = { headers: { 'Content-Type': 'multipart/form-data' }, transformRequest: (d: unknown) => d, timeout: 60_000 };

const data = <T>(p: Promise<{ data: DataResponse<T> }>) => p.then((r) => r.data.data);

/* ------------------------------------------------------------------ auth -- */

export const getMobileConfig = () => data<MobileConfig>(api.get('/auth/mobile-config'));

/** phone: 10 digits; the server adds +91. */
export const sendOtp = (phone: string, pushToken?: string | null) =>
  data<OtpSendResponse>(api.post('/auth/otp/send', { phone: `+91${phone}`, ...(pushToken && { push_token: pushToken }) }));

export async function verifyOtp(phone: string, otp: string) {
  const device = await getDeviceInfo();
  return data<OtpVerifyResponse>(api.post('/auth/otp/verify', { phone: `+91${phone}`, otp, device }));
}

export const logout = (refreshToken: string) => api.post('/auth/logout', { refresh_token: refreshToken });
export const acceptConsent = () => data<{ policy_version: string; accepted_at: string }>(api.post('/auth/consent'));
export const getMe = () => data<Me>(api.get('/auth/me'));

/* ------------------------------------------------------------ attendance -- */

const PUNCH_PATH: Record<PunchType, string> = {
  CHECK_IN: '/attendance/check-in',
  CHECK_OUT: '/attendance/check-out',
  BREAK_OUT: '/attendance/break-out',
  BREAK_IN: '/attendance/break-in',
};

/** POST /attendance/check-in | check-out | break-out | break-in (multipart, selfie required). */
export function punch(type: PunchType, fix: PunchFix, selfie: UploadFile) {
  const form = new FormData();
  for (const [k, v] of Object.entries(fix)) if (v !== undefined) form.append(k, String(v));
  appendFile(form, 'selfie', selfie);
  return data<PunchResult>(api.post(PUNCH_PATH[type], form, multipart));
}

/** POST /attendance/sync: queued offline check-ins / check-outs, selfie_<index> per item. */
export function syncPunches(items: (PunchFix & { punch_type: 'CHECK_IN' | 'CHECK_OUT' })[], selfies: UploadFile[]) {
  const form = new FormData();
  form.append('punches', JSON.stringify(items));
  selfies.forEach((f, i) => appendFile(form, `selfie_${i}`, f));
  return data<SyncResultItem[]>(api.post('/attendance/sync', form, multipart));
}

export const sendClientEvent = (body: { event: ClientEvent; attempt_type: 'CHECK_IN' | 'CHECK_OUT'; device_time: string; details?: Record<string, unknown> }) =>
  api.post('/attendance/client-events', body);

export const getToday = () => data<Today>(api.get('/me/today'));
export const getMonth = (month: string) => data<MonthAttendance>(api.get('/me/attendance', { params: { month } }));
export const getDay = (date: string) => data<DayDetail>(api.get(`/me/attendance/${date}`));
export const getHolidays = (from: string, to: string) => data<Holiday[]>(api.get('/me/holidays', { params: { from, to } }));
export const getProfile = () => data<Profile>(api.get('/me/profile'));
export const sendPings = (pings: Ping[]) =>
  data<{ accepted: number; skipped: number; ping_interval_min: number }>(api.post('/me/pings', { pings }));

/** Short-lived (300 s) link to a stored photo or attachment. */
export const getSignedUrl = (key: string) => data<{ url: string | null; expires_in: number }>(api.get('/files/signed-url', { params: { key } }));

/* ----------------------------------------------------------------- leave -- */

const page = <T>(p: Promise<{ data: PageResponse<T> }>) => p.then((r) => r.data.data);

export const getLeaveTypes = () => page<LeaveType>(api.get('/me/leave-types', { params: { limit: 100, sort: 'name' } }));
export const getLeaveBalances = (year: number) => page<LeaveBalance>(api.get('/me/leave-balances', { params: { year, limit: 100 } }));
export const getLeaveRequests = () => page<LeaveRequest>(api.get('/me/leave-requests', { params: { limit: 100 } }));

export function applyLeave(body: {
  leave_type_id: string;
  from_date: string;
  to_date: string;
  is_half_day: boolean;
  half_day_part?: HalfDayPart;
  reason: string;
  attachment?: UploadFile | null;
}) {
  const { attachment, ...fields } = body;
  if (!attachment) return data<LeaveRequest>(api.post('/me/leave-requests', fields));
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) if (v !== undefined) form.append(k, String(v));
  appendFile(form, 'attachment', attachment);
  return data<LeaveRequest>(api.post('/me/leave-requests', form, multipart));
}

export const cancelLeave = (id: string) => data<LeaveRequest>(api.post(`/me/leave-requests/${id}/cancel`));

/* -------------------------------------------------------- regularization -- */

export const getRegularizations = () => page<Regularization>(api.get('/me/regularizations', { params: { limit: 100 } }));
export const createRegularization = (body: {
  attendance_date: string;
  reg_type: RegType;
  requested_check_in?: string;
  requested_check_out?: string;
  site_id: string;
  reason: string;
}) => data<Regularization>(api.post('/me/regularizations', body));

/* ---------------------------------------------------------------- travel -- */

export const getTravelRequests = () => page<TravelRequest>(api.get('/me/travel-requests', { params: { limit: 100 } }));
/** Today's approved trip, or null. */
export const getMyIssues = () => page<IssueReport>(api.get('/me/issues', { params: { limit: 50 } }));
export const createIssue = (body: { category: IssueCategory; description: string; platform?: string; device_model?: string; os_version?: string; app_version?: string }) =>
  data<IssueReport>(api.post('/me/issues', body));
export const getTravelSites = () => data<TravelSite[]>(api.get('/me/travel/sites'));
export const getTravelToday = () => data<TravelRequest | null>(api.get('/me/travel/today'));
export const createTravelRequest = (body: { start_date: string; end_date: string; purpose: string; destinations: NewTravelDestination[] }) =>
  data<TravelRequest>(api.post('/me/travel-requests', body));
export const cancelTravelRequest = (id: string) => data<TravelRequest>(api.post(`/me/travel-requests/${id}/cancel`));

/* --------------------------------------------------------- notifications -- */

export const getNotifications = () => api.get<NoticePage>('/me/notifications', { params: { limit: 50 } }).then((r) => r.data);
export const markNotificationRead = (id: string) => api.post(`/me/notifications/${id}/read`);
