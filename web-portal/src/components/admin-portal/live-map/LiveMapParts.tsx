"use client";

import Link from "next/link";
import { Battery, BatteryFull, BatteryLow, BatteryMedium, BatteryWarning, MapPinOff, X } from "lucide-react";

import { Badge, IconButton, KeyValue, PersonCell } from "@/components/shared/ui";
import { StatusBadge } from "@/components/shared/ui/status";
import { MapLink } from "@/components/admin-portal/attendance/controls";
import { cn } from "@/lib/cn";
import { fmtTime } from "@/lib/format";
import { siteById, userById } from "@/lib/mock-data";
import { isStale, minutesSince, STALE_AFTER_MIN } from "@/lib/mock-livemap";
import type { LivePosition } from "@/lib/types";

export const PIN_GREEN = "#16a477";
export const PIN_RED = "#d94b55";

/** BRD 9.4: green inside, red outside or stale (> 30 min). */
export const pinColor = (p: LivePosition) => (p.insideSiteId && !isStale(p) ? PIN_GREEN : PIN_RED);

export function agoLabel(iso: string) {
  const m = minutesSince(iso);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  return `${h} h ${m % 60} min ago`;
}

export function LastSeen({ p }: { p: LivePosition }) {
  const stale = isStale(p);
  return (
    <span className="block leading-tight">
      <span className={cn("font-medium", stale ? "text-danger" : "text-ink")}>{agoLabel(p.lastSeenAt)}</span>
      <span className="block text-[11.5px] text-muted">
        {fmtTime(p.lastSeenAt)}
        {stale && " · stale"}
      </span>
    </span>
  );
}

export function BatteryCell({ pct }: { pct: number | null }) {
  if (pct == null) return <span className="text-subtle">–</span>;
  const Icon = pct < 10 ? BatteryWarning : pct < 25 ? BatteryLow : pct < 60 ? BatteryMedium : pct < 90 ? Battery : BatteryFull;
  return (
    <span className={cn("inline-flex items-center gap-1 font-medium", pct < 20 ? "text-danger" : pct < 40 ? "text-[#a86a10]" : "text-ink")}>
      <Icon size={16} />
      {pct}%
    </span>
  );
}

export function InsideBadge({ p }: { p: LivePosition }) {
  return p.insideSiteId ? (
    <Badge tone="green" dot>Inside</Badge>
  ) : (
    <Badge tone="red" dot>Outside · {p.distanceM.toLocaleString("en-IN")} m</Badge>
  );
}

/** Floating card over the map for the selected employee. */
export function SelectedPanel({ p, onClear }: { p: LivePosition; onClear: () => void }) {
  const user = userById(p.userId);
  const site = siteById(p.siteId);
  const inside = siteById(p.insideSiteId);
  if (!user) return null;
  return (
    <div className="absolute bottom-3 left-3 z-[500] w-[320px] rounded-[var(--radius-card)] border border-line bg-white p-4 shadow-xl">
      <div className="flex items-start justify-between gap-2">
        <PersonCell name={user.fullName} sub={user.employeeCode} size={34} href={`/users/${user.id}`} />
        <IconButton aria-label="Clear selection" onClick={onClear} className="-mr-2 -mt-1 h-8 w-8">
          <X size={16} />
        </IconButton>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <StatusBadge status={p.status} />
        <InsideBadge p={p} />
      </div>
      {!p.locationEnabled && (
        <p className="mt-2.5 flex items-center gap-1.5 rounded-[6px] bg-warning-soft px-2.5 py-1.5 text-[12.5px] text-[#a86a10]">
          <MapPinOff size={14} /> Location is OFF on the phone. Showing the last known position.
        </p>
      )}
      <div className="mt-2 divide-y divide-line">
        <KeyValue className="py-1.5" label="Checked in at" value={site?.name ?? "–"} />
        <KeyValue className="py-1.5" label="Now" value={inside ? `Inside ${inside.name}` : `${p.distanceM.toLocaleString("en-IN")} m from ${site?.name ?? "site"}`} />
        <KeyValue className="py-1.5" label="Last seen" value={<span className={isStale(p) ? "text-danger" : undefined}>{agoLabel(p.lastSeenAt)} · {p.source === "PING" ? "ping" : "check-in"}</span>} />
        <KeyValue className="py-1.5" label="Accuracy" value={p.accuracyM != null ? `${p.accuracyM} m` : "–"} />
        <KeyValue className="py-1.5" label="Battery" value={<BatteryCell pct={p.batteryPct} />} />
        <KeyValue className="py-1.5" label="Position" value={<MapLink lat={p.position.lat} lng={p.position.lng} />} />
      </div>
      <Link href={`/attendance/${encodeURIComponent(p.attendanceDayId)}`} className="mt-3 block text-center text-[13px] font-medium text-primary hover:underline">
        View today&apos;s attendance
      </Link>
      {isStale(p) && <p className="mt-1 text-center text-[11.5px] text-muted">No update for more than {STALE_AFTER_MIN} min</p>}
    </div>
  );
}
