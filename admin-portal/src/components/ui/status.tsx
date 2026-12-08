"use client";

import type { AttendanceStatus, BlockReason, DeviceStatus, PunchReview } from "@/lib/types";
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
