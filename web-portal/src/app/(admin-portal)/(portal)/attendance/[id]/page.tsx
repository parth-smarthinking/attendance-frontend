"use client";

import { useParams } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ArrowLeft, CalendarX2, CheckCircle2, Clock, History, MapPin, PencilLine, Timer } from "lucide-react";

import { PageHeader } from "@/components/shared/layout/PageHeader";
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Field,
  Input,
  LinkButton,
  Select,
  Textarea,
} from "@/components/shared/ui";
import { STATUS_META, StatusBadge } from "@/components/shared/ui/status";
import { GeoMap, type MapFence, type MapPin as GeoPin } from "@/components/shared/map/GeoMap";
import { DayFlags } from "@/components/admin-portal/attendance/DayFlags";
import { PunchCard } from "@/components/admin-portal/attendance/PunchCard";
import { isoFromIst, istHHmm, istMinutes } from "@/components/admin-portal/attendance/utils";
import { fmtDateTime, fmtLongDate, fmtMinutes, fmtTime, humanize } from "@/lib/format";
import { attendanceDays, auditLogs, deptById, punchById, shiftById, siteById, userById } from "@/lib/mock-data";
import type { AttendanceDay, AttendanceStatus, AuditLog, PunchReview } from "@/lib/types";

const STATUSES = Object.keys(STATUS_META) as AttendanceStatus[];

/** W4 — Attendance day detail: punch cards, map, admin edit (reason required), audit history. */
export default function AttendanceDayPage() {
  const params = useParams<{ id: string }>();
  const id = decodeURIComponent(String(params.id ?? ""));
  const original = attendanceDays.find((d) => d.id === id);

  if (!original) {
    return (
      <>
        <PageHeader
          title="Attendance day"
          breadcrumbs={[{ label: "Attendance", href: "/attendance" }, { label: "Not found" }]}
        />
        <Card>
          <EmptyState icon={<CalendarX2 size={28} />} title="Attendance record not found" text={`No attendance day exists with id "${id}".`} />
          <div className="flex justify-center pb-10">
            <LinkButton href="/attendance" variant="secondary">
              <ArrowLeft size={16} /> Back to attendance
            </LinkButton>
          </div>
        </Card>
      </>
    );
  }
  return <DayDetail key={original.id} original={original} />;
}

function DayDetail({ original }: { original: AttendanceDay }) {
  const [day, setDay] = useState<AttendanceDay>(original);
  const user = userById(day.userId)!;
  const shift = shiftById(day.shiftId);
  const inPunch = punchById(day.checkInPunchId);
  const outPunch = punchById(day.checkOutPunchId);
  const [reviews, setReviews] = useState<Record<string, PunchReview>>({
    ...(inPunch ? { [inPunch.id]: inPunch.review } : {}),
    ...(outPunch ? { [outPunch.id]: outPunch.review } : {}),
  });
  const [localHistory, setLocalHistory] = useState<AuditLog[]>([]);

  // Deep link from the list's Edit action (#edit)
  useEffect(() => {
    if (window.location.hash === "#edit") document.getElementById("edit")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const site = siteById(day.checkInSiteId) ?? siteById(user.primarySiteId);
  const fences: MapFence[] = site
    ? [{ id: site.id, name: site.name, type: site.geofenceType, center: site.center, radiusM: site.radiusM, polygon: site.polygon, highlight: true }]
    : [];
  const pins: GeoPin[] = [
    inPunch?.location && { id: inPunch.id, position: inPunch.location, label: `Check-in · ${fmtTime(inPunch.serverTime)}`, color: "#16a477", accuracyM: inPunch.accuracyM },
    outPunch?.location && { id: outPunch.id, position: outPunch.location, label: `Check-out · ${fmtTime(outPunch.serverTime)}`, color: "#173b75", accuracyM: outPunch.accuracyM },
  ].filter(Boolean) as GeoPin[];

  const history = useMemo(
    () => [...localHistory, ...auditLogs.filter((a) => a.entityType === "attendance_day" && a.entityId === day.id)],
    [localHistory, day.id],
  );

  return (
    <>
      <PageHeader
        title="Attendance day"
        subtitle={fmtLongDate(day.date)}
        breadcrumbs={[{ label: "Attendance", href: "/attendance" }, { label: `${user.employeeCode} · ${day.date}` }]}
        actions={
          <LinkButton href="/attendance" variant="secondary">
            <ArrowLeft size={16} /> Back to list
          </LinkButton>
        }
      />

      {/* Header card: employee, date, shift, status */}
      <Card className="mb-6">
        <div className="flex flex-wrap items-center gap-6 px-5 py-4">
          <div className="flex min-w-[240px] flex-1 items-center gap-4">
            <Avatar name={user.fullName} size={56} />
            <div>
              <p className="text-[17px] font-semibold text-ink">{user.fullName}</p>
              <p className="text-[13px] text-muted">
                {user.employeeCode} · {user.designation} · {deptById(user.departmentId)?.name}
              </p>
            </div>
          </div>
          <HeaderStat icon={<Clock size={16} />} label="Shift" value={shift ? `${shift.name} · ${shift.start}–${shift.end}` : "–"} />
          <HeaderStat icon={<Timer size={16} />} label="Worked" value={day.checkInAt && !day.checkOutAt ? "In progress" : fmtMinutes(day.workedMinutes)} />
          <HeaderStat icon={<MapPin size={16} />} label="Site" value={site?.name ?? "–"} />
          <div className="flex items-center gap-3">
            <StatusBadge status={day.status} />
            <DayFlags day={day} />
          </div>
        </div>
        <div className="grid grid-cols-2 border-t border-line text-[13px] sm:grid-cols-4">
          <Mini label="Check-in" value={fmtTime(day.checkInAt)} />
          <Mini label="Check-out" value={fmtTime(day.checkOutAt)} />
          <Mini label="Late by" value={day.lateMinutes ? `${day.lateMinutes} min` : "–"} warn={day.lateMinutes > (shift?.graceMin ?? 0)} />
          <Mini label="Early exit" value={day.checkOutAt && day.earlyExitMinutes ? `${day.earlyExitMinutes} min` : "–"} last />
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        <PunchCard
          type="CHECK_IN"
          punch={inPunch}
          user={user}
          review={inPunch ? reviews[inPunch.id] : "NONE"}
          onReview={(r) => inPunch && setReviews({ ...reviews, [inPunch.id]: r })}
        />
        <PunchCard
          type="CHECK_OUT"
          punch={outPunch}
          user={user}
          review={outPunch ? reviews[outPunch.id] : "NONE"}
          onReview={(r) => outPunch && setReviews({ ...reviews, [outPunch.id]: r })}
        />
      </div>

      <Card className="mt-6 overflow-hidden">
        <CardHeader
          title="Location"
          subtitle={site ? `${site.name} geofence · ${site.geofenceType === "CIRCLE" ? `${site.radiusM} m radius` : "polygon"}` : "No site"}
          icon={<MapPin size={18} />}
          actions={
            <div className="flex items-center gap-4 text-[12.5px] text-muted">
              <Legend color="#16a477" label="Check-in" />
              <Legend color="#173b75" label="Check-out" />
              <Legend color="#2864c5" label="Site fence" />
            </div>
          }
        />
        <div className="h-[420px]">
          <GeoMap fences={fences} pins={pins} center={site?.center} zoom={17} fitBounds />
        </div>
      </Card>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_1fr]">
        <EditPanel
          day={day}
          onSave={(next, reason) => {
            const before: Record<string, unknown> = {};
            const after: Record<string, unknown> = {};
            (["checkInAt", "checkOutAt", "status"] as const).forEach((k) => {
              if (day[k] !== next[k]) {
                before[k] = day[k];
                after[k] = next[k];
              }
            });
            setDay(next);
            setLocalHistory((h) => [
              {
                id: -(h.length + 1),
                createdAt: new Date().toISOString(),
                actorId: "u2",
                action: "EDIT_ATTENDANCE",
                entityType: "attendance_day",
                entityId: day.id,
                entityLabel: `${user.employeeCode} · ${day.date}`,
                reason,
                ipAddress: "10.0.4.21",
                before,
                after,
              },
              ...h,
            ]);
          }}
        />
        <HistoryCard entries={history} />
      </div>
    </>
  );
}

function HeaderStat({ icon, label, value }: { icon: ReactNode; label: string; value: ReactNode }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-soft text-primary">{icon}</span>
      <div>
        <p className="text-[12px] text-muted">{label}</p>
        <p className="text-[13.5px] font-medium text-ink">{value}</p>
      </div>
    </div>
  );
}

function Mini({ label, value, warn, last }: { label: string; value: string; warn?: boolean; last?: boolean }) {
  return (
    <div className={`px-5 py-3 ${last ? "" : "border-r border-line"}`}>
      <p className="text-muted">{label}</p>
      <p className={`mt-0.5 text-[15px] font-semibold ${warn ? "text-[#a86a10]" : "text-ink"}`}>{value}</p>
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
      {label}
    </span>
  );
}

function EditPanel({ day, onSave }: { day: AttendanceDay; onSave: (next: AttendanceDay, reason: string) => void }) {
  const [checkIn, setCheckIn] = useState(istHHmm(day.checkInAt));
  const [checkOut, setCheckOut] = useState(istHHmm(day.checkOutAt));
  const [status, setStatus] = useState<AttendanceStatus>(day.status);
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState<{ reason?: string; time?: string }>({});
  const [saved, setSaved] = useState(false);

  const dirty = checkIn !== istHHmm(day.checkInAt) || checkOut !== istHHmm(day.checkOutAt) || status !== day.status;

  const save = () => {
    const e: typeof errors = {};
    if (!reason.trim()) e.reason = "A reason is required for every manual attendance edit.";
    else if (reason.trim().length < 5) e.reason = "Please describe the reason (at least 5 characters).";
    if (checkOut && !checkIn) e.time = "Check-out needs a check-in time.";
    setErrors(e);
    setSaved(false);
    if (Object.keys(e).length) return;

    const checkInAt = checkIn ? isoFromIst(day.date, checkIn) : null;
    let checkOutAt = checkOut ? isoFromIst(day.date, checkOut) : null;
    if (checkInAt && checkOutAt && checkOutAt < checkInAt) {
      // crosses midnight (night shift): check-out is next day
      const d = new Date(checkOutAt);
      d.setUTCDate(d.getUTCDate() + 1);
      checkOutAt = d.toISOString();
    }
    const worked = checkInAt && checkOutAt ? Math.round((Date.parse(checkOutAt) - Date.parse(checkInAt)) / 60000) : 0;
    const shift = shiftById(day.shiftId);
    const [sh, sm] = (shift?.start ?? "00:00").split(":").map(Number);
    const lateMinutes = checkInAt ? Math.max(0, istMinutes(checkInAt) - (sh * 60 + sm)) : 0;
    onSave(
      {
        ...day,
        checkInAt,
        checkOutAt,
        status,
        workedMinutes: worked,
        lateMinutes,
        earlyExitMinutes: checkOutAt && shift ? Math.max(0, shift.fullDayMin - worked) : 0,
        isManuallyEdited: true,
        isAutoCheckout: checkOutAt === day.checkOutAt ? day.isAutoCheckout : false,
      },
      reason.trim(),
    );
    setReason("");
    setSaved(true);
  };

  return (
    <Card>
      <div id="edit" className="scroll-mt-24" />
      <CardHeader title="Edit attendance" subtitle="Admin only · every change is written to the audit log" icon={<PencilLine size={18} />} />
      <div className="space-y-4 px-5 py-4">
        {saved && (
          <div className="flex items-center gap-2 rounded-[var(--radius-control)] bg-success-soft px-3 py-2.5 text-[13px] font-medium text-[#0f7a58]">
            <CheckCircle2 size={16} /> Attendance updated and added to history.
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Check-in time" error={errors.time}>
            <Input type="time" value={checkIn} onChange={(e) => { setCheckIn(e.target.value); setSaved(false); }} />
          </Field>
          <Field label="Check-out time">
            <Input type="time" value={checkOut} onChange={(e) => { setCheckOut(e.target.value); setSaved(false); }} />
          </Field>
          <Field label="Status">
            <Select value={status} onChange={(e) => { setStatus(e.target.value as AttendanceStatus); setSaved(false); }}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{STATUS_META[s].label}</option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="Reason" required error={errors.reason} hint="Visible in the audit log and to the employee's manager.">
          <Textarea
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              if (errors.reason) setErrors({ ...errors, reason: undefined });
            }}
            placeholder="e.g. Forgot to check out — confirmed by supervisor"
            className={errors.reason ? "border-danger focus:border-danger focus:ring-danger/15" : ""}
            aria-invalid={!!errors.reason}
          />
        </Field>
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-line px-5 py-3">
        <span className="text-[12.5px] text-muted">{dirty ? "Unsaved changes" : "No changes"}</span>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            onClick={() => {
              setCheckIn(istHHmm(day.checkInAt));
              setCheckOut(istHHmm(day.checkOutAt));
              setStatus(day.status);
              setReason("");
              setErrors({});
            }}
          >
            Reset
          </Button>
          <Button onClick={save}>Save changes</Button>
        </div>
      </div>
    </Card>
  );
}

const FIELD_LABEL: Record<string, string> = {
  checkInAt: "Check-in",
  checkOutAt: "Check-out",
  check_in_at: "Check-in",
  check_out_at: "Check-out",
  status: "Status",
};

function fmtValue(key: string, v: unknown) {
  if (v == null) return "–";
  if (key === "status" && typeof v === "string") return STATUS_META[v as AttendanceStatus]?.label ?? humanize(v);
  if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}T/.test(v)) return fmtTime(v);
  return String(v);
}

function HistoryCard({ entries }: { entries: AuditLog[] }) {
  return (
    <Card>
      <CardHeader title="History" subtitle="Audit entries for this day" icon={<History size={18} />} />
      {!entries.length ? (
        <EmptyState icon={<History size={28} />} title="No changes yet" text="Manual edits to this day will appear here." />
      ) : (
        <ol className="divide-y divide-line">
          {entries.map((a) => {
            const actor = userById(a.actorId);
            const keys = [...new Set([...Object.keys(a.before ?? {}), ...Object.keys(a.after ?? {})])];
            return (
              <li key={a.id} className="flex gap-3 px-5 py-4">
                <Avatar name={actor?.fullName ?? "System"} size={32} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[13.5px]">
                    <span className="font-medium text-ink">{actor?.fullName ?? "System"}</span>
                    <Badge tone="blue">{humanize(a.action)}</Badge>
                    <span className="ml-auto text-[12px] text-muted">{fmtDateTime(a.createdAt)}</span>
                  </div>
                  {keys.length > 0 && (
                    <ul className="mt-2 space-y-1 text-[13px]">
                      {keys.map((k) => (
                        <li key={k} className="text-muted">
                          {FIELD_LABEL[k] ?? humanize(k)}:{" "}
                          <span className="text-subtle line-through">{fmtValue(k, a.before?.[k])}</span>
                          {" → "}
                          <span className="font-medium text-ink">{fmtValue(k, a.after?.[k])}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {a.reason && <p className="mt-2 rounded-[var(--radius-control)] bg-porcelain px-3 py-2 text-[13px] text-ink">{a.reason}</p>}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </Card>
  );
}
