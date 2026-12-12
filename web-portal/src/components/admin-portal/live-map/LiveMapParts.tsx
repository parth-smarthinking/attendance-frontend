"use client";

import Link from "next/link";
import { Battery, BatteryFull, BatteryLow, BatteryMedium, BatteryWarning, MapPinOff, X } from "lucide-react";

import { Badge, IconButton, KeyValue, PersonCell } from "@/components/shared/ui";
import { StatusBadge } from "@/components/shared/ui/status";
import { distanceM } from "@/components/shared/map/GeoMap";
import { MapLink } from "@/components/admin-portal/attendance/controls";
import { cn } from "@/lib/cn";
import { fmtTime } from "@/lib/format";
import type { LivePosition, Site } from "@/lib/types";

export const PIN_GREEN = "#16a477";
export const PIN_RED = "#d94b55";
/** On an approved trip, away from the usual sites. */
export const PIN_TRAVEL = "#7c5cd6";
/** The server marks a position stale after this many minutes (BRD 9.4). */
export const STALE_AFTER_MIN = 30;

/** Inside the check-in site with a fresh position. */
export const isInside = (p: LivePosition) => p.inside === true && !p.stale;
/** Has a position, and it is outside the check-in site. */
export const isOutside = (p: LivePosition) => p.inside === false;

/** BRD 9.4: green inside, red outside or stale (> 30 min). */
export const pinColor = (p: LivePosition) => (isInside(p) ? PIN_GREEN : p.travel && p.signal === "LIVE" ? PIN_TRAVEL : PIN_RED);

/** Metres from the check-in site's centre, when both are known. */
export const distanceFromSite = (p: LivePosition, site: Site | undefined) =>
  p.position && site ? Math.round(distanceM(p.position, site.center)) : null;

const minutesBetween = (iso: string, now: number) => Math.max(0, Math.floor((now - Date.parse(iso)) / 60_000));

/** "5 min ago", measured from `now` (when the data was fetched). */
export function agoLabel(iso: string, now: number) {
  const m = minutesBetween(iso, now);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  return `${h} h ${m % 60} min ago`;
}

export function LastSeen({ p, now }: { p: LivePosition; now: number }) {
  return (
    <span className="block leading-tight">
      <span className={cn("font-medium", p.stale ? "text-danger" : "text-ink")}>{agoLabel(p.lastSeenAt, now)}</span>
      <span className="block text-[11.5px] text-muted">
        {fmtTime(p.lastSeenAt)}
        {p.stale && " · stale"}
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

/** The last reading came with an almost empty battery: the phone most likely switched itself off. */
export const batteryDied = (p: LivePosition) => p.batteryPct != null && p.batteryPct <= 5;

/** Why the map may be out of date: pings stopped (no network, app closed, phone off) or location is off. */
export function SignalBadge({ p, now }: { p: LivePosition; now: number }) {
  if (p.signal === "LOCATION_OFF") return <Badge tone="amber" dot>Location off</Badge>;
  if (p.signal === "NO_SIGNAL" && batteryDied(p)) return <Badge tone="red" dot>Battery died? · {agoLabel(p.lastSeenAt, now)}</Badge>;
  if (p.signal === "NO_SIGNAL") return <Badge tone="amber" dot>No signal · {agoLabel(p.lastSeenAt, now)}</Badge>;
  return null;
}

export function TravelBadge({ p }: { p: LivePosition }) {
  return p.travel ? <Badge tone="purple" dot>On travel</Badge> : null;
}

export function InsideBadge({ p, distance }: { p: LivePosition; distance: number | null }) {
  if (p.travel && p.inside !== true) return <TravelBadge p={p} />;
  if (p.inside === true) return <Badge tone="green" dot>Inside</Badge>;
  if (p.inside === false)
    return <Badge tone="red" dot>Outside{distance != null ? ` · ${distance.toLocaleString("en-IN")} m` : ""}</Badge>;
  return <Badge tone="grey" dot>No position</Badge>;
}

/** Floating card over the map for the selected employee. */
export function SelectedPanel({
  p,
  now,
  siteById,
  onClear,
  routeShown,
  onRoute,
}: {
  p: LivePosition;
  now: number;
  siteById: (id: string | null | undefined) => Site | undefined;
  onClear: () => void;
  /** Today's route is drawn on the map. */
  routeShown: boolean;
  onRoute: () => void;
}) {
  const site = siteById(p.siteId);
  const insideSite = siteById(p.insideSiteId);
  const distance = distanceFromSite(p, site);
  const where =
    p.inside === true
      ? `Inside ${site?.name ?? "site"}`
      : p.inside === false
        ? insideSite
          ? `Inside ${insideSite.name} (another site)`
          : distance != null
            ? `${distance.toLocaleString("en-IN")} m from ${site?.name ?? "site"}`
            : "Outside the site"
        : "No position yet";
  return (
    <div className="absolute bottom-3 left-3 right-3 z-[500] sm:right-auto sm:w-[320px] rounded-[var(--radius-card)] border border-line bg-white p-4 shadow-xl">
      <div className="flex items-start justify-between gap-2">
        <PersonCell name={p.userName} sub={p.employeeCode} size={34} href={`/users/${p.userId}`} />
        <IconButton aria-label="Clear selection" onClick={onClear} className="-mr-2 -mt-1 h-8 w-8">
          <X size={16} />
        </IconButton>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <StatusBadge status={p.status} />
        <InsideBadge p={p} distance={distance} />
        {p.travel && p.inside === true && <TravelBadge p={p} />}
        <SignalBadge p={p} now={now} />
      </div>
      {p.signal === "NO_SIGNAL" && (
        <p className="mt-2.5 rounded-[6px] bg-warning-soft px-2.5 py-1.5 text-[12.5px] text-[#a86a10]">
          No location since {fmtTime(p.lastSeenAt)}
          {p.batteryPct != null ? ` (battery ${p.batteryPct}% then)` : ""}.{" "}
          {batteryDied(p)
            ? "The battery was almost empty, so the phone most likely switched off."
            : "No network, or the phone was switched off. Readings taken without network arrive once it is back."}{" "}
          Showing the last known place.
        </p>
      )}
      {p.travel && (
        <p className="mt-2.5 rounded-[6px] bg-[#f1edfc] px-2.5 py-1.5 text-[12.5px] text-[#5b3fb5]">
          On an approved trip: {p.travel.purpose}. Places: {p.travel.destinations.map((d) => d.name).join(" → ")}
        </p>
      )}
      {p.locationEnabled === false && (
        <p className="mt-2.5 flex items-center gap-1.5 rounded-[6px] bg-warning-soft px-2.5 py-1.5 text-[12.5px] text-[#a86a10]">
          <MapPinOff size={14} /> Location is OFF on the phone. Showing the last known position.
        </p>
      )}
      <div className="mt-2 divide-y divide-line">
        <KeyValue className="py-1.5" label="Checked in at" value={site?.name ?? "–"} />
        <KeyValue className="py-1.5" label="Now" value={where} />
        <KeyValue className="py-1.5" label="Last seen" value={<span className={p.stale ? "text-danger" : undefined}>{agoLabel(p.lastSeenAt, now)}</span>} />
        <KeyValue className="py-1.5" label="Position from" value={p.positionAt ? `${fmtTime(p.positionAt)} · ${agoLabel(p.positionAt, now)}` : "–"} />
        <KeyValue className="py-1.5" label="Accuracy" value={p.accuracyM != null ? `${Math.round(p.accuracyM)} m` : "–"} />
        <KeyValue className="py-1.5" label="Battery" value={<BatteryCell pct={p.batteryPct} />} />
        <KeyValue className="py-1.5" label="Position" value={p.position ? <MapLink lat={p.position.lat} lng={p.position.lng} /> : "–"} />
      </div>
      <Link href={`/attendance/${encodeURIComponent(p.attendanceDayId)}`} className="mt-3 block text-center text-[13px] font-medium text-primary hover:underline">
        View today&apos;s attendance
      </Link>
      <button type="button" onClick={onRoute} className="mt-1.5 block w-full text-center text-[13px] font-medium text-primary hover:underline">
        {routeShown ? "Hide today's route" : "Show today's route"}
      </button>
      {p.stale && <p className="mt-1 text-center text-[11.5px] text-muted">No position update for more than {STALE_AFTER_MIN} min</p>}
    </div>
  );
}
