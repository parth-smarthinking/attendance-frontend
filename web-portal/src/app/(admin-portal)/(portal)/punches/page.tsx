"use client";

import { useMemo, useState, type ReactNode } from "react";
import { AlertTriangle, Download, Eye, Fingerprint, RotateCcw, ShieldAlert, ShieldCheck, ShieldQuestion } from "lucide-react";

import { PageHeader } from "@/components/shared/layout/PageHeader";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  LinkButton,
  Modal,
  Pagination,
  PersonCell,
  Select,
  SearchInput,
  Table,
  Td,
  Textarea,
  Th,
  Tr,
} from "@/components/shared/ui";
import { ReviewBadge } from "@/components/shared/ui/status";
import { DateRangeInput, FilterChip, MapLink, PageSizeSelect, SortTh, useSort } from "@/components/admin-portal/attendance/controls";
import { compare, downloadCsv, inRange, istDate } from "@/components/admin-portal/attendance/utils";
import { cn } from "@/lib/cn";
import { fmtDate, fmtTime, humanize } from "@/lib/format";
import { LoadState, PageNotice, errorNotice, type Notice } from "@/components/admin-portal/PageNotice";
import { SelfieImage } from "@/components/admin-portal/SelfieImage";
import { listPunches, listUsers, reviewPunch, type PunchRow } from "@/lib/admin-portal/api";
import { useDeptScope } from "@/lib/admin-portal/dept-scope";
import { useRefData } from "@/lib/admin-portal/ref-data";
import { useToday } from "@/lib/today";
import { useAsync } from "@/lib/use-async";
import type { PunchReview, PunchType } from "@/lib/types";

type Punch = PunchRow;

type SortKey = "time" | "employee" | "distance" | "accuracy";
const SORT_VALUE: Record<SortKey, (p: Punch) => string | number | null> = {
  time: (p) => p.serverTime,
  employee: (p) => p.user.fullName,
  distance: (p) => p.distanceFromSiteM,
  accuracy: (p) => p.accuracyM,
};


/** W5 — Punches list: every check-in / check-out with location, device, selfie and review status. */
export default function PunchesPage() {
  const TODAY = useToday();
  const [fromState, setFrom] = useState<string | null>(null);
  const [toState, setTo] = useState<string | null>(null);
  const from = fromState ?? TODAY;
  const to = toState ?? TODAY;
  const { data, error, loading, reload } = useAsync(
    () => (from && to ? listPunches({ from, to }) : new Promise<Punch[]>(() => {})),
    [from, to],
  );
  const punches = useMemo(() => data ?? [], [data]);
  const { sites, siteById } = useRefData();
  const { data: allUsers } = useAsync(listUsers, []);
  const [deptId] = useDeptScope(); // top-bar department filter
  const deptOfUser = useMemo(() => new Map((allUsers ?? []).map((u) => [u.id, u.departmentId])), [allUsers]);
  const trackedUsers = useMemo(() => (allUsers ?? []).filter((u) => u.isAttendanceTracked), [allUsers]);
  const [notice, setNotice] = useState<Notice>(null);
  const [query, setQuery] = useState("");
  const [userId, setUserId] = useState("");
  const [siteId, setSiteId] = useState("");
  const [type, setType] = useState<"" | PunchType>("");
  const [review, setReview] = useState<"" | PunchReview>("");
  const [mismatchOnly, setMismatchOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const { sort, onSort } = useSort<SortKey>("time");

  // Reviews saved this visit, shown until the list reloads.
  const [reviews, setReviews] = useState<Record<string, { review: PunchReview; remark: string }>>({});
  const [reviewing, setReviewing] = useState<Punch | null>(null);
  const reviewOf = (p: Punch) => reviews[p.id]?.review ?? p.review;
  const remarkOf = (p: Punch) => reviews[p.id]?.remark ?? p.reviewRemark ?? "";

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = punches.filter((p) => {
      const u = p.user;
      if (!inRange(istDate(p.serverTime), from, to)) return false;
      if (userId && p.userId !== userId) return false;
      if (siteId && p.siteId !== siteId) return false;
      if (deptId && deptOfUser.get(p.userId) !== deptId) return false;
      if (type && p.type !== type) return false;
      if (review && (reviews[p.id]?.review ?? p.review) !== review) return false;
      if (mismatchOnly && !p.timeMismatch) return false;
      if (q && !`${u.fullName} ${u.employeeCode}`.toLowerCase().includes(q)) return false;
      return true;
    });
    const get = SORT_VALUE[sort.key];
    return filtered.sort((a, b) => (sort.dir === "asc" ? 1 : -1) * compare(get(a), get(b)));
  }, [punches, from, to, query, userId, siteId, deptId, deptOfUser, type, review, mismatchOnly, reviews, sort]);

  const pageRows = rows.slice((page - 1) * pageSize, page * pageSize);
  const reset = () => {
    setFrom(null);
    setTo(null);
    setQuery("");
    setUserId("");
    setSiteId("");
    setType("");
    setReview("");
    setMismatchOnly(false);
    setPage(1);
  };
  const filtersActive = query || userId || siteId || type || review || mismatchOnly || from !== TODAY || to !== TODAY;
  const p1 = <T,>(fn: (v: T) => void) => (v: T) => {
    fn(v);
    setPage(1);
  };

  const exportCsv = () =>
    downloadCsv(
      `punches_${from}_${to}.csv`,
      ["Server time", "Employee code", "Employee", "Type", "Source", "Site", "Distance (m)", "Accuracy (m)", "Latitude", "Longitude", "Device", "Time mismatch", "Review"],
      rows.map((p) => {
        const u = p.user;
        return [
          p.serverTime,
          u.employeeCode,
          u.fullName,
          humanize(p.type),
          humanize(p.source),
          p.siteName,
          p.distanceFromSiteM,
          p.accuracyM,
          p.location?.lat,
          p.location?.lng,
          p.deviceModel ? `${p.deviceModel} (${p.devicePlatform})` : "",
          p.timeMismatch ? "Yes" : "No",
          reviewOf(p),
        ];
      }),
    );

  return (
    <>
      <PageHeader
        title="Punches"
        subtitle="Every check-in and check-out with location, device and selfie"
        breadcrumbs={[{ label: "Attendance", href: "/attendance" }, { label: "Punches" }]}
        actions={
          <Button onClick={exportCsv} disabled={!rows.length}>
            <Download size={16} /> Export
          </Button>
        }
      />

      <PageNotice notice={notice} onDismiss={() => setNotice(null)} />
      {!data && <LoadState loading={loading || !TODAY} error={error} onRetry={reload} label="punches" />}

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-4">
          <SearchInput value={query} onChange={p1(setQuery)} placeholder="Search employee name or code" className="w-full max-w-sm" />
          <DateRangeInput from={from} to={to} max={TODAY} onChange={(f, t) => { setFrom(f); setTo(t); setPage(1); }} />
        </div>
        <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3">
          <Select value={userId} onChange={(e) => p1(setUserId)(e.target.value)} className="w-52" aria-label="Employee">
            <option value="">All employees</option>
            {trackedUsers.map((u) => (
              <option key={u.id} value={u.id}>{u.fullName} ({u.employeeCode})</option>
            ))}
          </Select>
          <Select value={siteId} onChange={(e) => p1(setSiteId)(e.target.value)} className="w-44" aria-label="Site">
            <option value="">All sites</option>
            {sites.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </Select>
          <Select value={type} onChange={(e) => p1(setType)(e.target.value as "" | PunchType)} className="w-40" aria-label="Type">
            <option value="">All types</option>
            <option value="CHECK_IN">Check-in</option>
            <option value="CHECK_OUT">Check-out</option>
          </Select>
          <Select value={review} onChange={(e) => p1(setReview)(e.target.value as "" | PunchReview)} className="w-44" aria-label="Review status">
            <option value="">Any review status</option>
            <option value="NONE">Not reviewed</option>
            <option value="SUSPICIOUS">Suspicious</option>
            <option value="VERIFIED">Verified</option>
          </Select>
          <FilterChip active={mismatchOnly} onClick={() => p1(setMismatchOnly)(!mismatchOnly)}>
            Time mismatch only
          </FilterChip>
          {filtersActive && (
            <Button variant="ghost" size="sm" onClick={reset}>
              <RotateCcw size={14} /> Reset
            </Button>
          )}
          <div className="ml-auto flex items-center gap-2 text-[13px] text-muted">
            {rows.length} punches
            <PageSizeSelect value={pageSize} onChange={(n) => { setPageSize(n); setPage(1); }} options={[15, 30, 50]} />
          </div>
        </div>

        {!pageRows.length ? (
          <EmptyState icon={<Fingerprint size={28} />} title="No punches found" text="Try a wider date range or clear some filters." />
        ) : (
          <Table>
            <thead>
              <tr>
                <SortTh label="Time" sortKey="time" sort={sort} onSort={onSort} />
                <SortTh label="Employee" sortKey="employee" sort={sort} onSort={onSort} />
                <Th>Type</Th>
                <Th>Source</Th>
                <Th>Site</Th>
                <SortTh label="Distance (m)" sortKey="distance" sort={sort} onSort={onSort} />
                <SortTh label="Accuracy (m)" sortKey="accuracy" sort={sort} onSort={onSort} />
                <Th>Lat, Lng</Th>
                <Th>Device</Th>
                <Th>Mismatch</Th>
                <Th>Selfie</Th>
                <Th>Review</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((p) => {
                const u = p.user;
                const site = siteById(p.siteId);
                const lowAcc = p.accuracyM != null && site?.maxAccuracyM != null && p.accuracyM > site.maxAccuracyM;
                return (
                  <Tr key={p.id}>
                    <Td>
                      <span className="font-medium">{fmtTime(p.serverTime)}</span>
                      <span className="block text-[12px] text-muted">{fmtDate(istDate(p.serverTime))}</span>
                    </Td>
                    <Td>
                      <PersonCell name={u.fullName} sub={u.employeeCode} size={30} href={`/users/${u.id}`} />
                    </Td>
                    <Td>
                      <Badge tone={p.type === "CHECK_IN" ? "green" : "navy"}>{p.type === "CHECK_IN" ? "Check-in" : "Check-out"}</Badge>
                    </Td>
                    <Td className="text-muted">{humanize(p.source)}</Td>
                    <Td className="text-muted">{p.siteName ?? "–"}</Td>
                    <Td>{p.distanceFromSiteM != null ? Math.round(p.distanceFromSiteM) : "–"}</Td>
                    <Td className={cn(lowAcc && "font-medium text-[#a86a10]")}>{p.accuracyM ?? "–"}</Td>
                    <Td>{p.location ? <MapLink lat={p.location.lat} lng={p.location.lng} /> : <span className="text-subtle">–</span>}</Td>
                    <Td>
                      {p.deviceModel || p.devicePlatform ? (
                        <>
                          <span className="font-medium">{p.deviceModel ?? "Unknown"}</span>
                          <span className="block text-[12px] text-muted">{p.devicePlatform === "IOS" ? "iOS" : p.devicePlatform === "WEB" ? "Web" : "Android"}</span>
                        </>
                      ) : (
                        <span className="text-subtle">–</span>
                      )}
                    </Td>
                    <Td>
                      {p.timeMismatch ? (
                        <span title="Device time differs from server time" className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#a86a10]">
                          <AlertTriangle size={15} className="text-warning" /> Yes
                        </span>
                      ) : (
                        <span className="text-subtle">–</span>
                      )}
                    </Td>
                    <Td>{p.selfieKey ? <SelfieImage storageKey={p.selfieKey} name={u.fullName} /> : <span className="text-subtle">–</span>}</Td>
                    <Td>
                      <ReviewBadge review={reviewOf(p)} />
                    </Td>
                    <Td className="text-right">
                      <span className="inline-flex items-center gap-1.5">
                        <LinkButton href={`/attendance/${p.attendanceDayId}`} variant="secondary" size="sm">
                          <Eye size={14} /> View
                        </LinkButton>
                        <Button variant="secondary" size="sm" onClick={() => setReviewing(p)}>
                          <ShieldQuestion size={14} /> Review
                        </Button>
                      </span>
                    </Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
        )}
        <Pagination page={page} pageSize={pageSize} total={rows.length} onPage={setPage} />
      </Card>

      {reviewing && (
        <ReviewModal
          punch={reviewing}
          current={reviewOf(reviewing)}
          currentRemark={remarkOf(reviewing)}
          onClose={() => setReviewing(null)}
          onSave={async (r, remark) => {
            const target = reviewing;
            try {
              if (r === "NONE") throw new Error("Choose Verified or Suspicious.");
              const res = await reviewPunch(target.id, r, remark);
              setReviews((prev) => ({ ...prev, [target.id]: { review: res.review_status, remark: res.review_remark ?? "" } }));
              setNotice({ tone: "success", text: `Punch of ${target.user.fullName} marked ${res.review_status === "VERIFIED" ? "verified" : "suspicious"}.` });
            } catch (e) {
              setNotice(errorNotice(e, "Couldn't save the review."));
            }
            setReviewing(null);
          }}
        />
      )}
    </>
  );
}

function ReviewModal({
  punch,
  current,
  currentRemark,
  onClose,
  onSave,
}: {
  punch: Punch;
  current: PunchReview;
  currentRemark: string;
  onClose: () => void;
  onSave: (r: PunchReview, remark: string) => void;
}) {
  const u = punch.user;
  const [choice, setChoice] = useState<PunchReview>(current === "NONE" ? "VERIFIED" : current);
  const [remark, setRemark] = useState(currentRemark);
  const [error, setError] = useState("");
  const submit = () => {
    if (!remark.trim()) {
      setError("Add a remark explaining the review.");
      return;
    }
    onSave(choice, remark.trim());
  };
  const opt = (value: PunchReview, label: string, text: string, icon: ReactNode, on: string) => (
    <button
      type="button"
      onClick={() => setChoice(value)}
      aria-pressed={choice === value}
      className={cn(
        "flex flex-1 items-start gap-3 rounded-[var(--radius-control)] border p-3 text-left transition-colors",
        choice === value ? on : "border-line-strong hover:bg-porcelain",
      )}
    >
      <span className="mt-0.5">{icon}</span>
      <span>
        <span className="block text-[13.5px] font-semibold text-ink">{label}</span>
        <span className="block text-[12px] text-muted">{text}</span>
      </span>
    </button>
  );
  return (
    <Modal
      open
      onClose={onClose}
      title="Review punch"
      subtitle={`${u.fullName} · ${punch.type === "CHECK_IN" ? "Check-in" : "Check-out"} at ${fmtTime(punch.serverTime)}, ${fmtDate(istDate(punch.serverTime))}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button variant={choice === "SUSPICIOUS" ? "danger" : "primary"} onClick={submit}>
            Save review
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex gap-3">
          {opt("VERIFIED", "Verified", "Punch looks genuine", <ShieldCheck size={18} className="text-success" />, "border-success bg-success-soft")}
          {opt("SUSPICIOUS", "Suspicious", "Flag for follow-up", <ShieldAlert size={18} className="text-danger" />, "border-danger bg-danger-soft")}
        </div>
        <Field label="Remark" required error={error}>
          <Textarea
            value={remark}
            onChange={(e) => {
              setRemark(e.target.value);
              setError("");
            }}
            placeholder="e.g. Selfie matches profile, location within site"
          />
        </Field>
      </div>
    </Modal>
  );
}
