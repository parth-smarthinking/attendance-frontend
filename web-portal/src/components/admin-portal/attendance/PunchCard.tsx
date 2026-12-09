"use client";

import { AlertTriangle, LogIn, LogOut, ShieldAlert, ShieldCheck } from "lucide-react";

import { Avatar, Badge, Button, Card, CardHeader, KeyValue } from "@/components/shared/ui";
import { SelfieThumb } from "@/components/shared/ui/SelfieThumb";
import { ReviewBadge } from "@/components/shared/ui/status";
import { fmtTime, humanize } from "@/lib/format";
import { deviceById, siteById } from "@/lib/mock-data";
import type { Punch, PunchReview, PunchType, User } from "@/lib/types";

import { MapLink } from "./controls";

/** W4 punch card: times, site, distance, accuracy, device, selfie vs profile photo, review actions. */
export function PunchCard({
  type,
  punch,
  user,
  review,
  onReview,
}: {
  type: PunchType;
  punch: Punch | undefined;
  user: User;
  review: PunchReview;
  onReview: (r: PunchReview) => void;
}) {
  const isIn = type === "CHECK_IN";
  const title = isIn ? "Check-in" : "Check-out";
  const icon = isIn ? <LogIn size={18} /> : <LogOut size={18} />;

  if (!punch) {
    return (
      <Card>
        <CardHeader title={title} icon={icon} />
        <div className="px-5 py-10 text-center text-[13.5px] text-muted">No {title.toLowerCase()} punch recorded for this day.</div>
      </Card>
    );
  }

  const device = deviceById(punch.deviceId);
  const site = siteById(punch.siteId);
  const mismatchMin =
    punch.deviceTime != null ? Math.round(Math.abs(Date.parse(punch.deviceTime) - Date.parse(punch.serverTime)) / 60000) : 0;
  const hasSelfie = punch.source === "MOBILE";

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
          <KeyValue label="Server time" value={<span className="text-[15px] font-semibold text-ink">{fmtTime(punch.serverTime)}</span>} />
          <KeyValue
            label="Device time"
            value={
              <span className="flex items-center justify-end gap-2">
                {fmtTime(punch.deviceTime)}
                {punch.timeMismatch && (
                  <Badge tone="amber">
                    <AlertTriangle size={12} /> Mismatch {mismatchMin} min
                  </Badge>
                )}
              </span>
            }
          />
          <KeyValue label="Site" value={site?.name ?? "–"} />
          <KeyValue
            label="Distance from site"
            value={punch.distanceFromSiteM != null ? `${Math.round(punch.distanceFromSiteM)} m` : "–"}
          />
          <KeyValue
            label="Accuracy"
            value={
              punch.accuracyM != null ? (
                <span className={site?.maxAccuracyM && punch.accuracyM > site.maxAccuracyM ? "text-[#a86a10]" : ""}>± {punch.accuracyM} m</span>
              ) : (
                "–"
              )
            }
          />
          <KeyValue label="Location" value={punch.location ? <MapLink lat={punch.location.lat} lng={punch.location.lng} /> : "–"} />
          <KeyValue label="Device" value={device ? `${device.model} · ${humanize(device.platform)}` : "–"} />
        </div>

        {/* Selfie next to profile photo */}
        <div className="flex gap-3 sm:flex-col">
          <figure className="text-center">
            <Avatar name={user.fullName} size={84} className="rounded-[10px]" />
            <figcaption className="mt-1 text-[11.5px] text-muted">Profile</figcaption>
          </figure>
          <figure className="text-center">
            {hasSelfie ? (
              <SelfieThumb name={user.fullName + type} size={84} className="rounded-[10px]" />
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
        <Button variant={review === "SUSPICIOUS" ? "danger" : "secondary"} size="sm" onClick={() => onReview(review === "SUSPICIOUS" ? "NONE" : "SUSPICIOUS")}>
          <ShieldAlert size={14} /> {review === "SUSPICIOUS" ? "Marked suspicious" : "Mark suspicious"}
        </Button>
        <Button variant={review === "VERIFIED" ? "success" : "secondary"} size="sm" onClick={() => onReview(review === "VERIFIED" ? "NONE" : "VERIFIED")}>
          <ShieldCheck size={14} /> {review === "VERIFIED" ? "Verified" : "Mark verified"}
        </Button>
      </div>
    </Card>
  );
}
