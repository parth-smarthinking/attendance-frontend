"use client";

import type { AlertSeverity, AlertStatus, AlertType, ApiKeyStatus, AttendanceStatus, BlockReason, DeviceStatus, FaceProfileStatus, HrmsRowResult, HrmsSyncSource, HrmsSyncStatus, LeaveRequestStatus, PunchReview, RegularizationType, RequestStatus, WebhookDeliveryStatus } from "@/lib/types";
import { humanize } from "@/lib/format";

import { Badge, type Tone } from "./index";

/** BRD 8.1 status colours: Present green, Late amber, Half Day orange, Absent red, Missed Checkout purple, Week Off grey, Holiday blue. */
export const STATUS_META: Record<AttendanceStatus, { label: string; tone: Tone; letter: string; color: string }> = {
  PRESENT: { label: "Present", tone: "green", letter: "P", color: "#16a477" },
  LATE: { label: "Late", tone: "amber", letter: "L", color: "#e9a23b" },
  HALF_DAY: { label: "Half Day", tone: "orange", letter: "H", color: "#ea7a2e" },
  ABSENT: { label: "Absent", tone: "red", letter: "A", color: "#d94b55" },
  MISSED_CHECKOUT: { label: "Missed Checkout", tone: "purple", letter: "M", color: "#7c5cd6" },
  WEEK_OFF: { label: "Week Off", tone: "grey", letter: "W", color: "#8a94a6" },
  HOLIDAY: { label: "Holiday", tone: "blue", letter: "HO", color: "#2864c5" },
};

export function StatusBadge({ status }: { status: AttendanceStatus }) {
  const m = STATUS_META[status];
  return (
    <Badge tone={m.tone} dot>
      {m.label}
    </Badge>
  );
}

const DEVICE_TONE: Record<DeviceStatus, Tone> = { APPROVED: "green", PENDING: "amber", REJECTED: "red", REVOKED: "grey" };
export function DeviceBadge({ status }: { status: DeviceStatus | null }) {
  if (!status) return <Badge tone="grey">No device</Badge>;
  return <Badge tone={DEVICE_TONE[status]} dot>{humanize(status)}</Badge>;
}

const REVIEW_TONE: Record<PunchReview, Tone> = { NONE: "grey", SUSPICIOUS: "red", VERIFIED: "green" };
export function ReviewBadge({ review }: { review: PunchReview }) {
  return <Badge tone={REVIEW_TONE[review]}>{review === "NONE" ? "Not reviewed" : humanize(review)}</Badge>;
}

/** Red only for the serious ones (BRD W6: MOCK_LOCATION, DEVICE_COMPROMISED). */
export function ReasonBadge({ reason }: { reason: BlockReason }) {
  const tone: Tone =
    reason === "MOCK_LOCATION" || reason === "DEVICE_COMPROMISED"
      ? "red"
      : reason === "OUTSIDE_GEOFENCE" || reason === "LOW_ACCURACY" || reason === "STALE_LOCATION"
        ? "amber"
        : reason === "LOCATION_OFF" || reason === "PERMISSION_DENIED"
          ? "purple"
          : "grey";
  return <Badge tone={tone}>{humanize(reason)}</Badge>;
}

export function ActiveBadge({ active }: { active: boolean }) {
  return <Badge tone={active ? "green" : "grey"} dot>{active ? "Active" : "Inactive"}</Badge>;
}

/** Phase 2 request status (overtime, leave, regularization). */
const REQUEST_TONE: Record<RequestStatus, Tone> = { PENDING: "amber", APPROVED: "green", REJECTED: "red", CANCELLED: "grey" };
export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  return <Badge tone={REQUEST_TONE[status]} dot>{humanize(status)}</Badge>;
}

/** Phase 2 alerts (BRD ALT-01). */
export const SEVERITY_META: Record<AlertSeverity, { label: string; tone: Tone; color: string }> = {
  HIGH: { label: "High", tone: "red", color: "#d94b55" },
  MEDIUM: { label: "Medium", tone: "amber", color: "#e9a23b" },
  LOW: { label: "Low", tone: "blue", color: "#2864c5" },
};
export function SeverityBadge({ severity }: { severity: AlertSeverity }) {
  const m = SEVERITY_META[severity];
  return <Badge tone={m.tone} dot>{m.label}</Badge>;
}

export const ALERT_TYPE_LABEL: Record<AlertType, string> = {
  MOCK_LOCATION_ATTEMPT: "Mock location",
  DEVICE_COMPROMISED: "Device compromised",
  LEFT_SITE: "Left site",
  LOCATION_OFF_DURING_SHIFT: "Location off in shift",
  NEW_DEVICE: "New device",
  REPEATED_BLOCKS: "Repeated blocks",
};
const ALERT_TYPE_TONE: Record<AlertType, Tone> = {
  MOCK_LOCATION_ATTEMPT: "red",
  DEVICE_COMPROMISED: "red",
  REPEATED_BLOCKS: "orange",
  LEFT_SITE: "amber",
  LOCATION_OFF_DURING_SHIFT: "purple",
  NEW_DEVICE: "blue",
};
export function AlertTypeBadge({ type }: { type: AlertType }) {
  return <Badge tone={ALERT_TYPE_TONE[type]}>{ALERT_TYPE_LABEL[type]}</Badge>;
}

const ALERT_STATUS_TONE: Record<AlertStatus, Tone> = { OPEN: "red", ACKNOWLEDGED: "amber", CLOSED: "grey" };
export function AlertStatusBadge({ status }: { status: AlertStatus }) {
  return <Badge tone={ALERT_STATUS_TONE[status]} dot>{humanize(status)}</Badge>;
}

/** Leave uses the shared Phase 2 request status colours. */
export function LeaveStatusBadge({ status }: { status: LeaveRequestStatus }) {
  return <RequestStatusBadge status={status} />;
}

/** Phase 2 regularization request type. */
export const REGULARIZATION_TYPE_META: Record<RegularizationType, { label: string; tone: Tone }> = {
  MISSED_CHECK_IN: { label: "Missed check-in", tone: "amber" },
  MISSED_CHECK_OUT: { label: "Missed check-out", tone: "purple" },
  WRONG_TIME: { label: "Wrong time", tone: "blue" },
};
export function RegularizationTypeBadge({ type }: { type: RegularizationType }) {
  const m = REGULARIZATION_TYPE_META[type];
  return <Badge tone={m.tone}>{m.label}</Badge>;
}

export const FACE_STATUS_META: Record<FaceProfileStatus, { label: string; tone: Tone }> = {
  NOT_ENROLLED: { label: "Not enrolled", tone: "grey" },
  ENROLLED: { label: "Enrolled", tone: "green" },
  PENDING: { label: "Waiting for approval", tone: "amber" },
};
export function FaceStatusBadge({ status }: { status: FaceProfileStatus }) {
  const m = FACE_STATUS_META[status];
  return <Badge tone={m.tone} dot>{m.label}</Badge>;
}

/* HRMS sync (W21). */
export const HRMS_RESULT_META: Record<HrmsRowResult, { label: string; tone: Tone }> = {
  CREATED: { label: "Created", tone: "green" },
  UPDATED: { label: "Updated", tone: "blue" },
  DEACTIVATED: { label: "Deactivated", tone: "orange" },
  REACTIVATED: { label: "Reactivated", tone: "purple" },
  UNCHANGED: { label: "Unchanged", tone: "grey" },
  ERROR: { label: "Error", tone: "red" },
};
export function HrmsResultBadge({ result }: { result: HrmsRowResult }) {
  const m = HRMS_RESULT_META[result];
  return <Badge tone={m.tone}>{m.label}</Badge>;
}

export function HrmsRunStatusBadge({ status }: { status: HrmsSyncStatus }) {
  return <Badge tone={status === "COMPLETED" ? "green" : "red"} dot>{status === "COMPLETED" ? "Completed" : "Failed"}</Badge>;
}

export const HRMS_SOURCE_LABEL: Record<HrmsSyncSource, string> = { UPLOAD: "Upload", API: "HRMS API", INBOX: "Nightly inbox" };

export const API_KEY_STATUS_META: Record<ApiKeyStatus, { label: string; tone: Tone }> = {
  ACTIVE: { label: "Active", tone: "green" },
  REVOKED: { label: "Revoked", tone: "red" },
};
export function ApiKeyStatusBadge({ status }: { status: ApiKeyStatus }) {
  const m = API_KEY_STATUS_META[status];
  return <Badge tone={m.tone} dot>{m.label}</Badge>;
}

export function WebhookStatusBadge({ active }: { active: boolean }) {
  return active ? <Badge tone="green" dot>Active</Badge> : <Badge tone="amber" dot>Paused</Badge>;
}

/** Result of a webhook delivery: "✓ 200", "✗ 500", "✗ No answer" or "Retrying". */
export function DeliveryResultBadge({ status, httpStatus }: { status: WebhookDeliveryStatus; httpStatus?: number | null }) {
  if (status === "PENDING") return <Badge tone="amber">Retrying{httpStatus ? ` · ${httpStatus}` : ""}</Badge>;
  const ok = status === "DELIVERED";
  return <Badge tone={ok ? "green" : "red"}>{ok ? "✓" : "✗"} {httpStatus ?? (ok ? "Delivered" : "No answer")}</Badge>;
}
