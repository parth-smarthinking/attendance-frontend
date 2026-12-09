"use client";

import Link from "next/link";
import { CircleCheck, Loader2, LocateOff, MapPinOff, Navigation, ShieldAlert, SignalLow } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/cn";
import type { LocationState, Presence } from "@/lib/user-portal/location";

/** LOC-02 / LOC-10: Location OFF / Outside X m / Inside <site>. */
export function LocationBanner({ loc, presence, onRetry }: { loc: LocationState; presence: Presence | null; onRetry: () => void }) {
  if (loc.kind === "checking") {
    return (
      <Banner tone="grey" icon={<Loader2 size={20} className="animate-spin" />} title="Checking your location…">
        Getting a GPS fix. Keep this page open.
      </Banner>
    );
  }
  if (loc.kind === "unsupported") {
    return (
      <Banner tone="red" icon={<MapPinOff size={20} />} title="Location isn't available">
        This browser can&apos;t share your location. Open this page in Chrome or Safari on your phone.
      </Banner>
    );
  }
  if (loc.kind === "denied") {
    return (
      <Banner
        tone="red"
        icon={<ShieldAlert size={20} />}
        title="Location permission is blocked"
        action={
          <Link href="/me/location" className="rounded-full bg-white px-3.5 py-1.5 text-[12.5px] font-semibold text-danger shadow-sm">
            Fix it
          </Link>
        }
      >
        You can&apos;t mark attendance until you allow location for this site.
      </Banner>
    );
  }
  if (loc.kind === "off") {
    return (
      <Banner
        tone="red"
        icon={<LocateOff size={20} />}
        title="Location is OFF"
        action={
          <button type="button" onClick={onRetry} className="rounded-full bg-white px-3.5 py-1.5 text-[12.5px] font-semibold text-danger shadow-sm">
            Retry
          </button>
        }
      >
        {loc.message} Turn on Location from your phone&apos;s quick settings, then tap Retry.
      </Banner>
    );
  }
  if (!presence) {
    return (
      <Banner tone="red" icon={<MapPinOff size={20} />} title="No site assigned">
        You aren&apos;t assigned to an active site. Contact HR.
      </Banner>
    );
  }
  if (presence.kind === "weak") {
    return (
      <Banner tone="amber" icon={<SignalLow size={20} />} title={`Weak GPS signal (±${Math.round(presence.accuracy)} m)`}>
        Needs ±{presence.limit} m or better. Move near a window or step outside for a moment.
      </Banner>
    );
  }
  if (presence.kind === "outside") {
    return (
      <Banner tone="amber" icon={<Navigation size={20} />} title={`Outside site · ${presence.distanceM.toLocaleString("en-IN")} m away`}>
        You are {presence.distanceM.toLocaleString("en-IN")} m from {presence.siteName}. Go inside the site to mark attendance.
      </Banner>
    );
  }
  return (
    <Banner tone="green" icon={<CircleCheck size={20} />} title={`Inside ${presence.siteName}`}>
      GPS accuracy ±{Math.round(presence.accuracy)} m. You can mark attendance.
    </Banner>
  );
}

const TONES = {
  green: "border-success/25 bg-success-soft text-[#0f7a58]",
  amber: "border-warning/30 bg-warning-soft text-[#8f5a0c]",
  red: "border-danger/25 bg-danger-soft text-[#b3343e]",
  grey: "border-line bg-white text-muted",
} as const;

function Banner({ tone, icon, title, action, children }: { tone: keyof typeof TONES; icon: ReactNode; title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <div role="status" className={cn("flex items-start gap-3 rounded-[16px] border px-4 py-3.5", TONES[tone])}>
      <span className="mt-0.5 shrink-0">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-[14.5px] font-semibold">{title}</p>
        <p className="mt-0.5 text-[12.5px] leading-[18px] opacity-90">{children}</p>
      </div>
      {action && <div className="shrink-0 self-center">{action}</div>}
    </div>
  );
}
