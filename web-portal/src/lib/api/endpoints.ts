/**
 * Every backend call the admin portal makes, with its method, path and payload types.
 * Paths are relative to API_BASE (BRD 7: /api/v1). Paths marked "assumed" are not in the
 * BRD yet: confirm them with the backend team before relying on them.
 *
 * A fetch helper can infer types from a descriptor:
 *   async function call<E extends AnyEndpoint>(e: E, opts: { body?: BodyOf<E>; query?: QueryOf<E> }): Promise<ResponseOf<E>>
 */

import type { DataResponse, Id, ListResponse } from "./common";
import type * as A from "./attendance";
import type * as Al from "./alerts";
import type * as Au from "./auth";
import type * as AL from "./audit-logs";
import type * as B from "./blocked-attempts";
import type * as Da from "./dashboard";
import type * as De from "./departments";
import type * as Dv from "./devices";
import type * as F from "./files";
import type * as H from "./holidays";
import type * as LM from "./live-map";
import type * as Me from "./me";
import type * as OT from "./overtime";
import type * as P from "./punches";
import type * as R from "./reports";
import type * as Se from "./settings";
import type * as Sh from "./shifts";
import type * as Si from "./sites";
import type * as U from "./users";

export const API_BASE = "/api/v1";

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
/** json: JSON body. multipart: FormData body. file: response is a file download. */
export type BodyKind = "json" | "multipart" | "none";

export interface Endpoint<TRes, TBody = never, TQuery = never> {
  method: HttpMethod;
  path: string;
  body: BodyKind;
  /** Phantom field so TypeScript keeps the generic types; never set at runtime. */
  readonly __types?: { res: TRes; body: TBody; query: TQuery };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyEndpoint = Endpoint<any, any, any>;
export type ResponseOf<E> = E extends Endpoint<infer R, unknown, unknown> ? R : never;
export type BodyOf<E> = E extends Endpoint<unknown, infer B, unknown> ? B : never;
export type QueryOf<E> = E extends Endpoint<unknown, unknown, infer Q> ? Q : never;

/** 204 / file responses. */
export type NoContent = void;
export type FileDownload = Blob;

const get = <TRes, TQuery = never>(path: string) =>
  ({ method: "GET", path, body: "none" }) as Endpoint<TRes, never, TQuery>;
const post = <TRes, TBody = never>(path: string, body: BodyKind = "json") =>
  ({ method: "POST", path, body }) as Endpoint<TRes, TBody>;
const put = <TRes, TBody>(path: string) => ({ method: "PUT", path, body: "json" }) as Endpoint<TRes, TBody>;
const patch = <TRes, TBody>(path: string) => ({ method: "PATCH", path, body: "json" }) as Endpoint<TRes, TBody>;
const del = (path: string) => ({ method: "DELETE", path, body: "none" }) as Endpoint<NoContent>;

export const endpoints = {
  auth: {
    login: post<DataResponse<Au.LoginResponse>, Au.LoginRequest>("/auth/login"),
    loginOtp: post<DataResponse<Au.LoginOtpResponse>, Au.LoginOtpRequest>("/auth/login/otp"),
    otpSend: post<DataResponse<Au.OtpSendResponse>, Au.OtpSendRequest>("/auth/otp/send"),
    otpVerify: post<DataResponse<Au.OtpVerifyResponse>, Au.OtpVerifyRequest>("/auth/otp/verify"),
    refresh: post<DataResponse<Au.RefreshResponse>, Au.RefreshRequest>("/auth/refresh"),
    logout: post<NoContent, Au.LogoutRequest>("/auth/logout"),
    me: get<DataResponse<Au.MeResponse>>("/auth/me"),
    consent: post<DataResponse<{ policy_version: string; accepted_at: string }>>("/auth/consent"),
  },

  dashboard: {
    today: get<DataResponse<Da.DashboardTodayResponse>, Da.DashboardTodayQuery>("/dashboard/today"),
    /** assumed */
    trend: get<DataResponse<Da.DashboardTrendResponse>, Da.DashboardTrendQuery>("/dashboard/trend"),
  },

  attendance: {
    list: get<ListResponse<A.AttendanceDayDto>, A.AttendanceListQuery>("/attendance"),
    detail: (id: Id) => get<DataResponse<A.AttendanceDayDetailDto>>(`/attendance/${id}`),
    edit: (id: Id) => patch<DataResponse<A.AttendanceEditResponse>, A.AttendanceEditRequest>(`/attendance/${id}`),
  },

  punches: {
    list: get<ListResponse<P.PunchDto>, P.PunchListQuery>("/punches"),
    review: (id: Id) => patch<DataResponse<P.PunchReviewResponse>, P.PunchReviewRequest>(`/punches/${id}/review`),
  },

  blockedAttempts: {
    list: get<ListResponse<B.BlockedAttemptDto>, B.BlockedAttemptListQuery>("/blocked-attempts"),
  },

  users: {
    list: get<ListResponse<U.UserDto>, U.UserListQuery>("/users"),
    create: post<DataResponse<U.CreateUserResponse>, U.CreateUserRequest>("/users"),
    detail: (id: Id) => get<DataResponse<U.UserDetailDto>>(`/users/${id}`),
    update: (id: Id) => patch<DataResponse<U.UpdateUserResponse>, U.UpdateUserRequest>(`/users/${id}`),
    deactivate: (id: Id) => post<DataResponse<U.UserStatusChangeResponse>>(`/users/${id}/deactivate`),
    activate: (id: Id) => post<DataResponse<U.UserStatusChangeResponse>>(`/users/${id}/activate`),
    replaceSites: (id: Id) => put<DataResponse<U.UserDetailDto>, U.ReplaceUserSitesRequest>(`/users/${id}/sites`),
    assignShift: (id: Id) => post<DataResponse<U.AssignUserShiftResponse>, U.AssignUserShiftRequest>(`/users/${id}/shifts`),
    uploadPhoto: (id: Id) => post<DataResponse<U.UserPhotoResponse>, U.UserPhotoForm>(`/users/${id}/photo`, "multipart"),
    import: post<DataResponse<U.UserImportResponse>, U.UserImportForm>("/users/import", "multipart"),
    importTemplate: get<FileDownload>("/users/import/template"),
  },

  devices: {
    list: get<ListResponse<Dv.DeviceDto>, Dv.DeviceListQuery>("/devices"),
    approve: (id: Id) => post<DataResponse<Dv.DeviceActionResponse>, Dv.DeviceApproveRequest>(`/devices/${id}/approve`),
    reject: (id: Id) => post<DataResponse<Dv.DeviceActionResponse>, Dv.DeviceRejectRequest>(`/devices/${id}/reject`),
    revoke: (id: Id) => post<DataResponse<Dv.DeviceActionResponse>, Dv.DeviceRevokeRequest>(`/devices/${id}/revoke`),
  },

  sites: {
    list: get<ListResponse<Si.SiteDto>, Si.SiteListQuery>("/sites"),
    create: post<DataResponse<Si.CreateSiteResponse>, Si.CreateSiteRequest>("/sites"),
    detail: (id: Id) => get<DataResponse<Si.SiteDto>>(`/sites/${id}`),
    update: (id: Id) => patch<DataResponse<Si.UpdateSiteResponse>, Si.UpdateSiteRequest>(`/sites/${id}`),
    remove: (id: Id) => del(`/sites/${id}`),
    users: (id: Id) => get<Si.SiteUserDto[]>(`/sites/${id}/users`),
  },

  shifts: {
    list: get<ListResponse<Sh.ShiftDto>, Sh.ShiftListQuery>("/shifts"),
    create: post<DataResponse<Sh.CreateShiftResponse>, Sh.CreateShiftRequest>("/shifts"),
    detail: (id: Id) => get<DataResponse<Sh.ShiftDto>>(`/shifts/${id}`),
    update: (id: Id) => patch<DataResponse<Sh.UpdateShiftResponse>, Sh.UpdateShiftRequest>(`/shifts/${id}`),
  },

  holidays: {
    list: get<ListResponse<H.HolidayDto>, H.HolidayListQuery>("/holidays"),
    create: post<DataResponse<H.CreateHolidayResponse>, H.CreateHolidayRequest>("/holidays"),
    update: (id: Id) => patch<DataResponse<H.UpdateHolidayResponse>, H.UpdateHolidayRequest>(`/holidays/${id}`),
    remove: (id: Id) => del(`/holidays/${id}`),
  },

  departments: {
    list: get<ListResponse<De.DepartmentDto>, De.DepartmentListQuery>("/departments"),
    create: post<DataResponse<De.DepartmentResponse>, De.CreateDepartmentRequest>("/departments"),
    update: (id: Id) => patch<DataResponse<De.DepartmentResponse>, De.UpdateDepartmentRequest>(`/departments/${id}`),
  },

  reports: {
    daily: get<R.DailyReportResponse, R.DailyReportQuery>("/reports/daily"),
    muster: get<DataResponse<R.MusterReportResponse>, R.MusterReportQuery>("/reports/muster"),
    late: get<R.LateReportResponse, R.LateReportQuery>("/reports/late"),
    blocked: get<R.BlockedReportResponse, R.BlockedReportQuery>("/reports/blocked"),
    punchAudit: get<R.PunchAuditReportResponse, R.PunchAuditReportQuery>("/reports/punch-audit"),
    payroll: get<R.PayrollReportResponse, R.PayrollReportQuery>("/reports/payroll"),
    export: post<DataResponse<R.ReportExportResponse> | FileDownload, R.ReportExportRequest>("/reports/export"),
    exportStatus: (id: Id) => get<DataResponse<R.ReportExportDto>>(`/reports/exports/${id}`),
    /** assumed */
    exports: get<ListResponse<R.ReportExportDto>, R.ReportExportListQuery>("/reports/exports"),
  },

  settings: {
    list: get<DataResponse<Se.SettingsResponse>>("/settings"),
    update: patch<DataResponse<Se.UpdateSettingsResponse>, Se.UpdateSettingsRequest>("/settings"),
  },

  auditLogs: {
    list: get<ListResponse<AL.AuditLogDto>, AL.AuditLogListQuery>("/audit-logs"),
  },

  files: {
    signedUrl: get<DataResponse<F.SignedUrlResponse>, F.SignedUrlQuery>("/files/signed-url"),
  },

  /** Phase 2 (BRD 9.3) */
  overtime: {
    list: get<ListResponse<OT.OvertimeRequestDto>, OT.OvertimeListQuery>("/overtime-requests"),
    approve: (id: Id) => post<DataResponse<OT.OvertimeDecisionResponse>, OT.OvertimeApproveRequest>(`/overtime-requests/${id}/approve`),
    reject: (id: Id) => post<DataResponse<OT.OvertimeDecisionResponse>, OT.OvertimeRejectRequest>(`/overtime-requests/${id}/reject`),
  },

  alerts: {
    list: get<ListResponse<Al.AlertDto>, Al.AlertListQuery>("/alerts"),
    acknowledge: (id: Id) => post<DataResponse<Al.AlertActionResponse>, Al.AlertActionRequest>(`/alerts/${id}/acknowledge`),
    close: (id: Id) => post<DataResponse<Al.AlertActionResponse>, Al.AlertActionRequest>(`/alerts/${id}/close`),
  },

  liveMap: {
    list: get<DataResponse<LM.LiveMapResponse>, LM.LiveMapQuery>("/live-map"),
  },

  /** Employee self-service (BRD 7.3): web pages under /me and the mobile app. */
  me: {
    today: get<DataResponse<Me.MeTodayResponse>>("/me/today"),
    month: get<DataResponse<Me.MonthAttendanceResponse>, Me.MeMonthQuery>("/me/attendance"),
    day: (date: string) => get<DataResponse<Me.DayDetailResponse>>(`/me/attendance/${date}`),
    profile: get<DataResponse<Me.ProfileResponse>>("/me/profile"),
    pushToken: patch<NoContent, Me.PushTokenRequest>("/me/device/push-token"),
    /** multipart: build the body with toPunchFormData() */
    checkIn: post<DataResponse<Me.CheckInResponse>, Me.PunchForm>("/attendance/check-in", "multipart"),
    checkOut: post<DataResponse<Me.CheckOutResponse>, Me.PunchForm>("/attendance/check-out", "multipart"),
    clientEvent: post<NoContent, Me.ClientEventRequest>("/attendance/client-events"),
  },

  health: get<{ status: "ok" }>("/health"),
} as const;
