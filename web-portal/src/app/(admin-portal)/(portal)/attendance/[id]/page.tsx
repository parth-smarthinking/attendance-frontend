"use client";

import { useParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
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
import { isoFromIst, istHHmm } from "@/components/admin-portal/attendance/utils";
import { LoadState, PageNotice, errorNotice, type Notice } from "@/components/admin-portal/PageNotice";
import {
  editAttendanceDay,
  getAttendanceDay,
  listAuditFor,
  reviewPunch,
  toAttendanceEditRequest,
  toDayRow,
  type DayRow,
} from "@/lib/admin-portal/api";
import { useRefData } from "@/lib/admin-portal/ref-data";
import { errorMessage, isApiError, type AttendanceDayDetailDto, type AttendanceDayPunchDto } from "@/lib/api";
import { fmtDateTime, fmtLongDate, fmtMinutes, fmtTime, humanize } from "@/lib/format";
import { useAsync } from "@/lib/use-async";
import type { AttendanceStatus, AuditLog, PunchReview } from "@/lib/types";

const STATUSES = Object.keys(STATUS_META) as AttendanceStatus[];

/** W4 — Attendance day detail: punch cards, map, admin edit (reason required), audit history. */
export default function AttendanceDayPage() {
  const params = useParams<{ id: string }>();
  const id = decodeURIComponent(String(params.id ?? ""));
  const { data, error, loading, reload } = useAsync(() => getAttendanceDay(id), [id]);
  const notFound = isApiError(error) && (error.code === "NOT_FOUND" || error.code === "VALIDATION_ERROR");

  if (notFound) {
    return (
      <>
        <PageHeader
          title="Attendance day"
          breadcrumbs={[{ label: "Attendance", href: "/attendance" }, { label: "Not found" }]}
        />
        <Card>
          <EmptyState icon={<CalendarX2 size={28} />} title="Attendance record not found" text="This attendance day doesn't exist or was removed." />
          <div className="flex justify-center pb-10">
            <LinkButton href="/attendance" variant="secondary">
              <ArrowLeft size={16} /> Back to attendance
            </LinkButton>
          </div>
        </Card>
      </>
    );
  }
  if (!data) {
    return (
      <>
        <PageHeader title="Attendance day" breadcrumbs={[{ label: "Attendance", href: "/attendance" }, { label: "Loading" }]} />
        <LoadState loading={loading} error={error} onRetry={reload} label="this attendance day" />
      </>
    );
  }
  return <DayDetail key={data.id} initial={data} />;
}

function DayDetail({ initial }: { initial: AttendanceDayDetailDto }) {
  const [dto, setDto] = useState(initial);
  const day = toDayRow(dto);
  const user = day.user;
  const { shiftById, siteById } = useRefData();
  const shift = shiftById(day.shiftId);
  // Every check-in → check-out pair of the day (an employee may check out and in again several times).
  const sessions = sessionsOf(dto.punches);
  const [reviews, setReviews] = useState<Record<string, PunchReview>>({});
  const reviewOf = (p: AttendanceDayPunchDto | undefined) => (p ? (reviews[p.id] ?? p.review_status) : "NONE");
  const [reviewBusy, setReviewBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const { data: historyData, reload: reloadHistory } = useAsync(() => listAuditFor("attendance_day", dto.id), [dto.id]);
  const history = historyData ?? [];

  // Deep link from the list's Edit action (#edit)
  useEffect(() => {
    if (window.location.hash === "#edit") document.getElementById("edit")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const review = async (punchId: string, r: Exclude<PunchReview, "NONE">) => {
    setReviewBusy(true);
    try {
      const res = await reviewPunch(punchId, r);
      setReviews((prev) => ({ ...prev, [punchId]: res.review_status }));
      setNotice({ tone: "success", text: `Punch marked ${r === "VERIFIED" ? "verified" : "suspicious"}.` });
    } catch (e) {
      setNotice(errorNotice(e, "Couldn't save the review."));
    } finally {
      setReviewBusy(false);
    }
  };

  const site = siteById(day.checkInSiteId) ?? siteById(day.checkOutSiteId);
  const fences: MapFence[] = site
    ? [{ id: site.id, name: site.name, type: site.geofenceType, center: site.center, radiusM: site.radiusM, polygon: site.polygon, highlight: true }]
    : [];
  const pins: GeoPin[] = dto.map.points.map((pt) => ({
    id: pt.punch_id,
    position: { lat: pt.lat, lng: pt.lng },
    label: `${pt.punch_type === "CHECK_IN" ? "Check-in" : "Check-out"} · ${fmtTime(dto.punches.find((p) => p.id === pt.punch_id)?.server_time ?? null)}`,
    color: pt.punch_type === "CHECK_IN" ? "#16a477" : "#173b75",
    accuracyM: pt.accuracy_m,
  }));
  const center = site?.center ?? pins[0]?.position;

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

      <PageNotice notice={notice} onDismiss={() => setNotice(null)} />

      {/* Header card: employee, date, shift, status */}
      <Card className="mb-6">
        <div className="flex flex-wrap items-center gap-6 px-5 py-4">
          <div className="flex min-w-[240px] flex-1 items-center gap-4">
            <Avatar name={user.fullName} size={56} />
            <div>
              <p className="text-[17px] font-semibold text-ink">{user.fullName}</p>
              <p className="text-[13px] text-muted">
                {user.employeeCode}
                {day.departmentName ? ` · ${day.departmentName}` : ""}
              </p>
            </div>
          </div>
          <HeaderStat
            icon={<Clock size={16} />}
            label="Shift"
            value={dto.shift ? `${dto.shift.name}${shift ? ` · ${shift.start}–${shift.end}` : ""}` : "–"}
          />
          <HeaderStat icon={<Timer size={16} />} label="Worked" value={day.checkInAt && !day.checkOutAt ? "In progress" : fmtMinutes(day.workedMinutes)} />
          <HeaderStat icon={<MapPin size={16} />} label="Site" value={day.checkInSiteName ?? day.checkOutSiteName ?? "–"} />
          <div className="flex items-center gap-3">
            <StatusBadge status={day.status} />
            <DayFlags day={day} />
          </div>
        </div>
        <div className="grid grid-cols-2 border-t border-line text-[13px] sm:grid-cols-4">
          <Mini label="Check-in" value={fmtTime(day.checkInAt)} />
          <Mini label="Check-out" value={fmtTime(day.checkOutAt)} />
          <Mini label="Late by" value={day.lateMinutes ? `${day.lateMinutes} min` : "–"} warn={day.isLate} />
          <Mini label="Early exit" value={day.checkOutAt && day.earlyExitMinutes ? `${day.earlyExitMinutes} min` : "–"} last />
        </div>
        {sessions.length > 1 && (
          <p className="border-t border-line px-5 py-2.5 text-[13px] text-muted">
            {sessions.length} sessions today: checked out and in again {sessions.length - 1} {sessions.length === 2 ? "time" : "times"}
            {dto.away_minutes ? `, away ${fmtMinutes(dto.away_minutes)} (not counted as worked)` : ""}.
          </p>
        )}
      </Card>

      {sessions.map((s, i) => (
        <section key={s.in?.id ?? s.out?.id ?? i} className={i ? "mt-6" : ""}>
          {sessions.length > 1 && <h3 className="mb-3 text-[14px] font-semibold text-ink">Session {i + 1}</h3>}
          <div className="grid gap-6 xl:grid-cols-2">
            {(["CHECK_IN", "CHECK_OUT"] as const).map((type) => {
              const p = type === "CHECK_IN" ? s.in : s.out;
              const name = type === "CHECK_IN" ? "Check-in" : "Check-out";
              return (
                <PunchCard
                  key={type}
                  type={type}
                  label={sessions.length > 1 ? `${name} ${i + 1}` : undefined}
                  punch={p}
                  userName={user.fullName}
                  profileUrl={dto.profile_photo_url}
                  review={reviewOf(p)}
                  busy={reviewBusy}
                  onReview={(r) => p && review(p.id, r)}
                />
              );
            })}
          </div>
        </section>
      ))}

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
          {center ? (
            <GeoMap fences={fences} pins={pins} center={center} zoom={17} fitBounds />
          ) : (
            <EmptyState icon={<MapPin size={28} />} title="No location" text="This day has no punch with a location." />
          )}
        </div>
      </Card>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_1fr]">
        <EditPanel
          day={day}
          finalized={dto.is_finalized}
          onSave={async (next, reason) => {
            setDto(await editAttendanceDay(dto.id, toAttendanceEditRequest(day, next, reason)));
            reloadHistory();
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

function EditPanel({
  day,
  finalized,
  onSave,
}: {
  day: DayRow;
  finalized: boolean;
  onSave: (next: Pick<DayRow, "checkInAt" | "checkOutAt" | "status">, reason: string) => Promise<void>;
}) {
  const [checkIn, setCheckIn] = useState(istHHmm(day.checkInAt));
  const [checkOut, setCheckOut] = useState(istHHmm(day.checkOutAt));
  const [status, setStatus] = useState<AttendanceStatus>(day.status);
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState<{ reason?: string; time?: string; form?: string }>({});
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const dirty = checkIn !== istHHmm(day.checkInAt) || checkOut !== istHHmm(day.checkOutAt) || status !== day.status;

  /** PATCH /attendance/:id. New times become MANUAL punches; the server recalculates worked/late minutes. */
  const save = async () => {
    const e: typeof errors = {};
    if (!dirty) e.form = "Change a time or the status first.";
    if (!reason.trim()) e.reason = "A reason is required for every manual attendance edit.";
    else if (reason.trim().length < 5) e.reason = "Please describe the reason (at least 5 characters).";
    else if (reason.trim().length > 255) e.reason = "Keep the reason under 255 characters.";
    if (checkOut && !checkIn) e.time = "Check-out needs a check-in time.";
    if ((day.checkInAt && !checkIn) || (day.checkOutAt && !checkOut)) e.time = "A recorded time can be changed but not removed.";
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
    // Unchanged fields keep the original ISO value so they aren't sent.
    const next = {
      checkInAt: checkIn === istHHmm(day.checkInAt) ? day.checkInAt : checkInAt,
      checkOutAt: checkOut === istHHmm(day.checkOutAt) ? day.checkOutAt : checkOutAt,
      status,
    };
    setSaving(true);
    try {
      await onSave(next, reason.trim());
      setReason("");
      setSaved(true);
    } catch (err) {
      setErrors({ form: errorMessage(err, "Couldn't save the change.") });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <div id="edit" className="scroll-mt-24" />
      <CardHeader title="Edit attendance" subtitle="Admin only · every change is written to the audit log" icon={<PencilLine size={18} />} />
      <div className="space-y-4 px-5 py-4">
        {finalized && (
          <p className="rounded-[var(--radius-control)] bg-warning-soft px-3 py-2.5 text-[13px] text-[#a86a10]">
            This day is finalized for payroll; the server may refuse changes.
          </p>
        )}
        {errors.form && (
          <p role="alert" className="rounded-[var(--radius-control)] bg-danger-soft px-3 py-2.5 text-[13px] text-danger">
            {errors.form}
          </p>
        )}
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
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3">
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
              setSaved(false);
            }}
          >
            Reset
          </Button>
          <Button onClick={save} disabled={saving}>{saving ? "Saving…" : "Save changes"}</Button>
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
  worked_minutes: "Worked minutes",
  late_minutes: "Late minutes",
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
            const actor = a.actorId ? { fullName: a.actorName ?? "Unknown" } : null;
            // before/after hold the whole day; show only the fields an admin edits that changed.
            const keys = Object.keys(FIELD_LABEL).filter(
              (k) => (a.before?.[k] !== undefined || a.after?.[k] !== undefined) && JSON.stringify(a.before?.[k]) !== JSON.stringify(a.after?.[k]),
            );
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

/** Pairs each check-in with the check-out after it. A day with no punches still shows one empty pair. */
function sessionsOf(punches: AttendanceDayPunchDto[]) {
  const out: { in?: AttendanceDayPunchDto; out?: AttendanceDayPunchDto }[] = [];
  for (const p of [...punches].sort((a, b) => Date.parse(a.server_time) - Date.parse(b.server_time))) {
    const last = out[out.length - 1];
    if (p.punch_type === "CHECK_IN") {
      if (!last || last.in || last.out) out.push({ in: p });
    } else if (p.punch_type === "CHECK_OUT") {
      if (last && !last.out) last.out = p;
      else out.push({ out: p });
    }
  }
  return out.length ? out : [{}];
}
