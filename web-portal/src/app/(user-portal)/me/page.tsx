"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CalendarCheck2, CalendarClock, Camera, Coffee, LogIn, LogOut, MapPin, PartyPopper, Timer } from "lucide-react";

import { FaceStatusCard } from "@/components/user-portal/FaceStatusCard";
import { EmployeeGate } from "@/components/user-portal/EmployeeShell";
import { LocationBanner } from "@/components/user-portal/LocationBanner";
import { useNow } from "@/components/user-portal/ui";
import { PageHeader } from "@/components/shared/layout/PageHeader";
import { GeoMap } from "@/components/shared/map/GeoMap";
import { Badge, Card, CardHeader, EmptyState, KpiCard, LinkButton, Table, Td, Th, Tr } from "@/components/shared/ui";
import { StatusBadge } from "@/components/shared/ui/status";
import { cn } from "@/lib/cn";
import { presenceOf, useLiveLocation } from "@/lib/user-portal/location";
import { clientEvent, getMonth, getToday } from "@/lib/user-portal/api";
import { fmtHm, refreshStore, sessionStore, todayIst } from "@/lib/user-portal/store";
import { useAsync } from "@/lib/user-portal/use-async";
import { fmtDate, fmtLongDate, fmtMinutes, fmtTime, fmtWeekday } from "@/lib/format";

/** M6 — Employee dashboard: today's punch card with live location, KPIs, map and recent days. */
export default function EmployeeHomePage() {
  return (
    <EmployeeGate>
      <EmployeeHomeScreen />
    </EmployeeGate>
  );
}

function EmployeeHomeScreen() {
  const router = useRouter();
  const { n } = refreshStore.use();
  const session = sessionStore.use();
  const { data: today, error } = useAsync(getToday, [n]);
  const month = todayIst().slice(0, 7);
  const { data: monthData } = useAsync(() => getMonth(month), [month, n]);
  const [retry, setRetry] = useState(0);
  const loc = useLiveLocation(today?.sites, retry);
  const now = useNow(15_000);
  const [hint, setHint] = useState<string | null>(null);

  // Keep the device status in the session current (M4 gate).
  useEffect(() => {
    const s = sessionStore.get();
    if (today?.device_status && s && s.deviceStatus !== today.device_status) sessionStore.set({ ...s, deviceStatus: today.device_status });
  }, [today]);

  // First sign-in: show the location explainer once (M5).
  useEffect(() => {
    if (session && !session.locationIntroSeen) router.replace("/me/location");
  }, [session, router]);

  if (error) return <Card className="p-6 text-center text-[14px] text-danger">{error.message}</Card>;
  if (!today || !session) return null;

  const presence = loc.kind === "fix" ? presenceOf(loc.fix, today.sites) : null;
  // Without an approved face the server refuses every punch.
  const face = today.face_verification?.required && today.face_verification.status !== "ACTIVE" ? today.face_verification : null;
  const canPunch = presence?.kind === "inside" && !face;
  const checkedIn = today.state === "CHECKED_IN";
  const done = today.state === "CHECKED_OUT";
  // /me/today has no site name; the month list has it for today's row.
  const checkInSite = monthData?.days.find((d) => d.date === today.date)?.site ?? null;
  const punchType = checkedIn ? "CHECK_OUT" : "CHECK_IN";
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "numeric", hourCycle: "h23" }).format(now));
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const liveWorked = today.check_in_at ? Math.max(0, Math.round((now - new Date(today.check_in_at).getTime()) / 60_000)) : 0;
  const worked = done ? (today.worked_minutes ?? 0) : liveWorked;
  const isLate = !!(today.late_minutes && today.shift && today.late_minutes > today.shift.grace_min);
  const summary = monthData?.summary;
  const recent = (monthData?.days ?? []).filter((d) => d.status && d.date < today.date).reverse().slice(0, 7);

  function onPunch() {
    if (canPunch) return router.push("/me/punch");
    if (face) return setHint(face.status === "PENDING" ? "You can check in after an admin approves your face photos." : "Verify your face first.");
    // LOC-11 / BRD 5.1: attempts with location off or denied are reported to the server.
    if (loc.kind === "off" || loc.kind === "denied") {
      void clientEvent({
        event: loc.kind === "off" ? "LOCATION_OFF" : "PERMISSION_DENIED",
        attempt_type: punchType,
        device_time: new Date().toISOString(),
        details: {},
      });
      setHint(loc.kind === "off" ? "Turn on location to mark attendance." : "Allow location access to mark attendance.");
      return;
    }
    setHint(
      presence?.kind === "outside"
        ? `You need to be inside ${presence.siteName} to ${checkedIn ? "check out" : "check in"}.`
        : "Waiting for your location.",
    );
  }

  return (
    <div>
      <PageHeader
        title={`${greeting}, ${session.fullName.split(" ")[0]}`}
        subtitle={fmtLongDate(today.date)}
        actions={
          <LinkButton href="/me/attendance" variant="secondary">
            <CalendarCheck2 size={16} /> My attendance
          </LinkButton>
        }
      />

      {face && <FaceStatusCard face={face} />}

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <KpiCard
          label="Check in"
          value={fmtTime(today.check_in_at)}
          sub={today.check_in_at ? (isLate ? `Late by ${today.late_minutes} min` : "On time") : "Not checked in yet"}
          icon={<LogIn size={18} />}
          tone={today.check_in_at ? (isLate ? "amber" : "green") : "grey"}
        />
        <KpiCard
          label="Check out"
          value={fmtTime(today.check_out_at)}
          sub={checkedIn ? "Still checked in" : done ? "Finished for today" : "–"}
          icon={<LogOut size={18} />}
          tone={done ? "navy" : "grey"}
        />
        <KpiCard label="Worked today" value={checkedIn && !worked ? "0h 00m" : worked ? fmtMinutes(worked) : "–"} sub={checkedIn ? "Live, updates every minute" : "Hours on site"} icon={<Timer size={18} />} tone="blue" />
        <KpiCard
          label="This month"
          value={summary ? `${summary.present + summary.late} ${summary.present + summary.late === 1 ? "day" : "days"}` : "–"}
          sub={summary ? `${summary.late} late · ${summary.absent} absent · ${fmtMinutes(summary.total_minutes)}` : "Loading…"}
          icon={<CalendarCheck2 size={18} />}
          tone="purple"
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        {/* Mark attendance */}
        <Card>
          <CardHeader
            title="Mark attendance"
            subtitle="Check in and out from inside your site, with a selfie"
            icon={<Camera size={18} />}
            actions={today.status ? <StatusBadge status={today.status} /> : <Badge tone="grey">Not checked in</Badge>}
          />
          <div className="space-y-4 p-5">
            <div className="flex items-center gap-3 rounded-[var(--radius-card)] bg-gradient-to-br from-navy to-primary px-4 py-3.5 text-white">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15">
                <CalendarClock size={19} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[11.5px] font-medium uppercase tracking-wide text-white/70">Today&apos;s shift</p>
                <p className="text-[15px] font-semibold">
                  {today.shift ? `${today.shift.name} · ${fmtHm(today.shift.start)} – ${fmtHm(today.shift.end)}` : "No shift assigned"}
                </p>
              </div>
              {today.shift && <span className="hidden text-[12px] text-white/75 sm:block">Grace {today.shift.grace_min} min</span>}
              {today.holiday ? (
                <Badge className="bg-white text-primary">{today.holiday.name}</Badge>
              ) : today.is_week_off ? (
                <Badge className="bg-white">Week off</Badge>
              ) : null}
            </div>

            {(today.holiday || today.is_week_off) && !today.check_in_at && (
              <p className="flex items-center gap-2 text-[13px] text-muted">
                {today.holiday ? <PartyPopper size={16} className="text-primary" /> : <Coffee size={16} />}
                {today.holiday ? `Today is a holiday (${today.holiday.name}).` : "Today is your week off."} Check in only if you are working today.
              </p>
            )}

            <LocationBanner loc={loc} presence={presence} onRetry={() => setRetry((r) => r + 1)} />

            {done ? (
              <div className="py-8 text-center">
                <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success-soft text-success">
                  <PartyPopper size={30} />
                </span>
                <p className="mt-3 text-[18px] font-semibold">You&apos;re done for today</p>
                <p className="mt-1 text-[13px] text-muted">
                  {fmtTime(today.check_in_at)} – {fmtTime(today.check_out_at)} · worked {fmtMinutes(worked)}
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-6 py-4 sm:flex-row sm:justify-center sm:gap-10">
                <button
                  type="button"
                  onClick={onPunch}
                  aria-disabled={!canPunch}
                  className={cn(
                    "relative flex h-[172px] w-[172px] shrink-0 flex-col items-center justify-center rounded-full text-white transition-transform active:scale-[0.97] focus-visible:outline-none focus-visible:ring-4",
                    canPunch
                      ? checkedIn
                        ? "bg-gradient-to-br from-[#f08a3c] to-[#d9622a] shadow-[0_14px_34px_rgb(217_98_42/0.35)] hover:scale-[1.02] focus-visible:ring-st-halfday/30"
                        : "bg-gradient-to-br from-[#22b98a] to-success shadow-[0_14px_34px_rgb(22_164_119/0.35)] hover:scale-[1.02] focus-visible:ring-success/30"
                      : "cursor-not-allowed bg-[#c5ccd8] shadow-none",
                  )}
                >
                  {checkedIn ? <LogOut size={32} /> : <LogIn size={32} />}
                  <span className="mt-2 text-[19px] font-semibold">{checkedIn ? "Check Out" : "Check In"}</span>
                  <span className="mt-1 flex items-center gap-1 text-[11.5px] font-medium text-white/85">
                    <Camera size={13} /> Selfie required
                  </span>
                </button>
                <div className="max-w-[260px] text-center sm:text-left">
                  <p className="text-[15px] font-semibold text-ink">
                    {checkedIn ? `Checked in at ${fmtTime(today.check_in_at)}` : "You haven't checked in yet"}
                  </p>
                  <p className={cn("mt-1 text-[13px]", hint ? "text-danger" : "text-muted")}>
                    {hint ??
                      (canPunch
                        ? `Click the button to take your selfie and ${checkedIn ? "check out" : "check in"}.`
                        : "The button turns on when you are inside your site.")}
                  </p>
                  {checkInSite && (
                    <p className="mt-2 flex items-center justify-center gap-1.5 text-[12.5px] text-muted sm:justify-start">
                      <MapPin size={14} /> {checkInSite}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </Card>

        {/* Map */}
        <Card className="flex flex-col overflow-hidden">
          <CardHeader
            title="Your location"
            subtitle={today.sites.length ? `Assigned: ${today.sites.map((s) => s.name).join(", ")}` : "No site assigned"}
            icon={<MapPin size={18} />}
            actions={
              loc.kind === "fix" ? (
                <Badge tone={canPunch ? "green" : "amber"} dot>
                  ±{Math.round(loc.fix.accuracy)} m
                </Badge>
              ) : null
            }
          />
          {today.sites.length > 0 && (
            <GeoMap
              className="min-h-[320px] flex-1"
              fitBounds
              fences={today.sites.map((s) => ({ id: s.id, name: s.name, type: s.geofence_type, center: s.center, radiusM: s.radius_m, polygon: s.polygon }))}
              pins={loc.kind === "fix" ? [{ id: "me", position: loc.fix, label: "You", color: "#16a477", accuracyM: loc.fix.accuracy }] : []}
            />
          )}
        </Card>
      </div>

      {/* Recent days */}
      <Card className="mt-5">
        <CardHeader
          title="Recent days"
          subtitle="Your last 7 days this month"
          icon={<CalendarCheck2 size={18} />}
          actions={
            <Link href="/me/attendance" className="text-[13px] font-medium text-primary hover:underline">
              View all
            </Link>
          }
        />
        {recent.length === 0 ? (
          <EmptyState title="No days yet this month" text="Your attendance will show here." />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Date</Th>
                <Th>Status</Th>
                <Th>Check in</Th>
                <Th>Check out</Th>
                <Th>Worked</Th>
                <Th>Late</Th>
              </tr>
            </thead>
            <tbody>
              {recent.map((d) => (
                <Tr key={d.date} onClick={() => router.push(`/me/attendance?date=${d.date}`)}>
                  <Td>
                    <span className="font-medium">{fmtDate(d.date)}</span>
                    <span className="ml-2 text-[12px] text-muted">{fmtWeekday(d.date)}</span>
                  </Td>
                  <Td>
                    <StatusBadge status={d.status!} />
                  </Td>
                  <Td>{fmtTime(d.check_in_at)}</Td>
                  <Td>
                    {fmtTime(d.check_out_at)}
                    {d.is_auto_checkout && <span className="ml-2 text-[11.5px] text-st-missed">auto</span>}
                  </Td>
                  <Td>{fmtMinutes(d.worked_minutes)}</Td>
                  <Td className={d.late_minutes && d.status === "LATE" ? "text-[#a86a10]" : "text-muted"}>
                    {d.late_minutes && d.status === "LATE" ? `${d.late_minutes} min` : "–"}
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
