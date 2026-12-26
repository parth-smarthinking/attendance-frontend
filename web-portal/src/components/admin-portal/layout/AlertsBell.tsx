"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Bell, ChevronRight, LifeBuoy, Plane, ScanFace } from "lucide-react";

import { ALERT_TYPE_LABEL, SEVERITY_META } from "@/components/shared/ui/status";
import { openAlertsSummary } from "@/lib/admin-portal/api";
import { adminSessionStore } from "@/lib/admin-portal/session";
import { pendingFacesSummary } from "@/lib/admin-portal/face-verifications";
import { ISSUE_CATEGORY_LABEL, openIssuesSummary } from "@/lib/admin-portal/issues";
import { pendingTravelSummary } from "@/lib/admin-portal/travel";
import { useAlertsVersion } from "@/lib/alerts-store";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { useAsync } from "@/lib/use-async";

const REFRESH_MS = 60_000;

/** Top-bar bell (BRD ALT-02): open-alert count and the latest open alerts, refreshed every minute. */
export function AlertsBell() {
  const signedIn = !!adminSessionStore.use();
  const version = useAlertsVersion();
  const [tick, setTick] = useState(0);
  const { data } = useAsync(
    () => (signedIn ? openAlertsSummary(6) : Promise.resolve({ total: 0, latest: [] })),
    [signedIn, version, tick],
  );
  const travel = useAsync(
    () => (signedIn ? pendingTravelSummary(3).catch(() => ({ total: 0, latest: [] })) : Promise.resolve({ total: 0, latest: [] })),
    [signedIn, version, tick],
  ).data;
  const issues = useAsync(
    () => (signedIn ? openIssuesSummary(3).catch(() => ({ total: 0, latest: [] })) : Promise.resolve({ total: 0, latest: [] })),
    [signedIn, version, tick],
  ).data;
  const faces = useAsync(
    () => (signedIn ? pendingFacesSummary(3).catch(() => ({ total: 0, latest: [] })) : Promise.resolve({ total: 0, latest: [] })),
    [signedIn, version, tick],
  ).data;
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!signedIn) return;
    const id = setInterval(() => setTick((t) => t + 1), REFRESH_MS);
    return () => clearInterval(id);
  }, [signedIn]);

  // Opening the list fetches the latest alerts.
  const toggle = () => {
    if (!open) setTick((t) => t + 1);
    setOpen(!open);
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const latest = data?.latest ?? [];
  const alertCount = data?.total ?? 0;
  const trips = travel?.latest ?? [];
  const tripCount = travel?.total ?? 0;
  const reports = issues?.latest ?? [];
  const issueCount = issues?.total ?? 0;
  const waitingFaces = faces?.latest ?? [];
  const faceCount = faces?.total ?? 0;
  const count = alertCount + tripCount + issueCount + faceCount;

  return (
    <div ref={ref} className="relative">
      <button suppressHydrationWarning
        type="button"
        aria-label={count ? `Alerts and requests, ${count} waiting` : "Alerts"}
        aria-expanded={open}
        onClick={toggle}
        className="relative flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-porcelain"
      >
        <Bell size={19} />
        {count > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger px-1 text-[10.5px] font-semibold leading-none text-white ring-2 ring-white">
            {count > 99 ? "99+" : count}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-3 top-16 z-40 overflow-hidden sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-[380px] rounded-[var(--radius-card)] border border-line bg-white shadow-xl">
          {faceCount > 0 && (
            <div className="border-b border-line bg-blue-50/60">
              <div className="flex items-center justify-between px-4 pt-3">
                <p className="text-[14px] font-semibold text-ink">Face photos to approve</p>
                <span className="text-[12.5px] text-muted">{faceCount} waiting</span>
              </div>
              <ul>
                {waitingFaces.map((f) => (
                  <li key={f.id}>
                    <Link href="/face-approvals" onClick={() => setOpen(false)} className="flex gap-3 px-4 py-2.5 hover:bg-porcelain">
                      <ScanFace size={15} className="mt-0.5 shrink-0 text-primary" aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-semibold text-ink">{f.user.fullName}</span>
                        <span className="block truncate text-[12.5px] text-muted">Can&apos;t check in until approved · {fmtDateTime(f.submittedAt)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {tripCount > 0 && (
            <div className="border-b border-line bg-purple-50/60">
              <div className="flex items-center justify-between px-4 pt-3">
                <p className="text-[14px] font-semibold text-ink">Travel requests</p>
                <span className="text-[12.5px] text-muted">{tripCount} waiting</span>
              </div>
              <ul>
                {trips.map((t) => (
                  <li key={t.id}>
                    <Link href="/travel-requests" onClick={() => setOpen(false)} className="flex gap-3 px-4 py-2.5 hover:bg-porcelain">
                      <Plane size={15} className="mt-0.5 shrink-0 text-violet-600" aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-semibold text-ink">{t.user.fullName} asks to travel</span>
                        <span className="block truncate text-[12.5px] text-muted">
                          {t.destinations.map((d) => d.name).join(", ")} · {t.startDate === t.endDate ? fmtDate(t.startDate) : `${fmtDate(t.startDate)} – ${fmtDate(t.endDate)}`}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {issueCount > 0 && (
            <div className="border-b border-line bg-amber-50/60">
              <div className="flex items-center justify-between px-4 pt-3">
                <p className="text-[14px] font-semibold text-ink">Reported issues</p>
                <span className="text-[12.5px] text-muted">{issueCount} open</span>
              </div>
              <ul>
                {reports.map((r) => (
                  <li key={r.id}>
                    <Link href="/issues" onClick={() => setOpen(false)} className="flex gap-3 px-4 py-2.5 hover:bg-porcelain">
                      <LifeBuoy size={15} className="mt-0.5 shrink-0 text-amber-600" aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-semibold text-ink">{r.user.fullName} · {ISSUE_CATEGORY_LABEL[r.category]}</span>
                        <span className="block truncate text-[12.5px] text-muted">{r.description}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="text-[14px] font-semibold text-ink">Alerts</p>
            <span className="text-[12.5px] text-muted">{alertCount} open</span>
          </div>
          {latest.length ? (
            <ul className="max-h-[50vh] divide-y sm:max-h-[380px] divide-line overflow-y-auto">
              {latest.map((a) => {
                return (
                  <li key={a.id}>
                    <Link href={`/alerts?alert=${a.id}`} onClick={() => setOpen(false)} className="flex gap-3 px-4 py-3 hover:bg-porcelain">
                      <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: SEVERITY_META[a.severity].color }} aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate text-[13px] font-semibold text-ink">{ALERT_TYPE_LABEL[a.type]}</span>
                          <span className="shrink-0 text-[11.5px] text-subtle">{fmtDateTime(a.createdAt)}</span>
                        </span>
                        <span className="block truncate text-[12.5px] text-muted">
                          {a.userName} · {a.message}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="px-4 py-8 text-center text-[13px] text-muted">No open alerts</p>
          )}
          <Link
            href="/alerts"
            onClick={() => setOpen(false)}
            className="flex items-center justify-center gap-1 border-t border-line px-4 py-2.5 text-[13px] font-medium text-primary hover:bg-porcelain"
          >
            View all alerts <ChevronRight size={14} />
          </Link>
        </div>
      )}
    </div>
  );
}
