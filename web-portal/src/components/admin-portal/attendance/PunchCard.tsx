"use client";

import { AlertTriangle, LogIn, LogOut, ShieldAlert, ShieldCheck } from "lucide-react";

import { Avatar, Badge, Button, Card, CardHeader, KeyValue } from "@/components/shared/ui";
import { ReviewBadge } from "@/components/shared/ui/status";
import { SelfieImage } from "@/components/admin-portal/SelfieImage";
import { useRefData } from "@/lib/admin-portal/ref-data";
import type { AttendanceDayPunchDto } from "@/lib/api";
import { fmtTime, humanize } from "@/lib/format";
import type { PunchReview, PunchType } from "@/lib/types";

import { MapLink } from "./controls";

/** W4 punch card: times, site, distance, accuracy, device, selfie vs profile photo, review actions. */
export function PunchCard({
  type,
  punch,
  userName,
  profileUrl,
  review,
  busy,
  onReview,
  label,
}: {
  /** Card title, e.g. "Check-in 2" when the day has several sessions. */
  label?: string;
  type: PunchType;
  punch: AttendanceDayPunchDto | undefined;
  userName: string;
  profileUrl: string | null;
  review: PunchReview;
  busy?: boolean;
  onReview: (r: Exclude<PunchReview, "NONE">) => void;
}) {
  const { siteById } = useRefData();
  const isIn = type === "CHECK_IN";
  const title = label ?? (isIn ? "Check-in" : "Check-out");
  const icon = isIn ? <LogIn size={18} /> : <LogOut size={18} />;

  if (!punch) {
    return (
      <Card>
        <CardHeader title={title} icon={icon} />
        <div className="px-5 py-10 text-center text-[13.5px] text-muted">No {title.toLowerCase()} punch recorded for this day.</div>
      </Card>
    );
  }

  const device = punch.device;
  const site = punch.site ? siteById(punch.site.id) : undefined;
  const mismatchMin =
    punch.device_time != null ? Math.round(Math.abs(Date.parse(punch.device_time) - Date.parse(punch.server_time)) / 60000) : 0;
  const hasSelfie = !!(punch.selfie_url || punch.selfie_key);

  return (
    <Card>
      <CardHeader
        title={title}
        icon={icon}
        subtitle={<span className="flex items-center gap-2">Source · {humanize(punch.source)}</span>}
        actions={<ReviewBadge review={review} />}
      />
      <div className="grid gap-5 px-5 py-4 sm:grid-cols-[1fr_auto]">
        <div className="divide-y divide-line">
          <KeyValue label="Server time" value={<span className="text-[15px] font-semibold text-ink">{fmtTime(punch.server_time)}</span>} />
          <KeyValue
            label="Device time"
            value={
              <span className="flex items-center justify-end gap-2">
                {fmtTime(punch.device_time)}
                {punch.time_mismatch && (
                  <Badge tone="amber">
                    <AlertTriangle size={12} /> Mismatch {mismatchMin} min
                  </Badge>
                )}
              </span>
            }
          />
          <KeyValue label="Site" value={punch.site?.name ?? "–"} />
          <KeyValue
            label="Distance from site"
            value={punch.distance_from_site_m != null ? `${Math.round(punch.distance_from_site_m)} m` : "–"}
          />
          <KeyValue
            label="Accuracy"
            value={
              punch.accuracy_m != null ? (
                <span className={site?.maxAccuracyM && punch.accuracy_m > site.maxAccuracyM ? "text-[#a86a10]" : ""}>± {punch.accuracy_m} m</span>
              ) : (
                "–"
              )
            }
          />
          <KeyValue label="Location" value={punch.latitude != null && punch.longitude != null ? <MapLink lat={punch.latitude} lng={punch.longitude} /> : "–"} />
          <KeyValue label="Battery" value={punch.battery_pct != null ? <span className={punch.battery_pct <= 15 ? "text-danger" : ""}>{punch.battery_pct}%</span> : "–"} />
          <KeyValue label="Device" value={device ? `${device.model ?? "Unknown"} · ${device.platform === "IOS" ? "iOS" : humanize(device.platform)}` : "–"} />
        </div>

        {/* Selfie next to profile photo */}
        <div className="flex gap-3 sm:flex-col">
          <figure className="text-center">
            {profileUrl ? (
              <SelfieImage url={profileUrl} name={userName} size={84} className="rounded-[10px]" />
            ) : (
              <Avatar name={userName} size={84} className="rounded-[10px]" />
            )}
            <figcaption className="mt-1 text-[11.5px] text-muted">Profile</figcaption>
          </figure>
          <figure className="text-center">
            {hasSelfie ? (
              <SelfieImage url={punch.selfie_url} storageKey={punch.selfie_key} name={userName} size={84} className="rounded-[10px]" />
            ) : (
              <span className="flex h-[84px] w-[84px] items-center justify-center rounded-[10px] border border-dashed border-line-strong text-[11.5px] text-subtle">
                No selfie
              </span>
            )}
            <figcaption className="mt-1 text-[11.5px] text-muted">Selfie</figcaption>
          </figure>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-3">
        <Button variant={review === "SUSPICIOUS" ? "danger" : "secondary"} size="sm" disabled={busy || review === "SUSPICIOUS"} onClick={() => onReview("SUSPICIOUS")}>
          <ShieldAlert size={14} /> {review === "SUSPICIOUS" ? "Marked suspicious" : "Mark suspicious"}
        </Button>
        <Button variant={review === "VERIFIED" ? "success" : "secondary"} size="sm" disabled={busy || review === "VERIFIED"} onClick={() => onReview("VERIFIED")}>
          <ShieldCheck size={14} /> {review === "VERIFIED" ? "Verified" : "Mark verified"}
        </Button>
      </div>
    </Card>
  );
}
