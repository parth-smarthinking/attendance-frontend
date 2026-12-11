"use client";

import { useMemo, useState } from "react";
import { Braces, Check, Download, FileJson, Filter, RotateCcw, ShieldCheck, X } from "lucide-react";

import { PageHeader } from "@/components/shared/layout/PageHeader";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  KeyValue,
  Modal,
  Pagination,
  PersonCell,
  Select,
  SearchInput,
  Table,
  Td,
  Th,
  Tr,
} from "@/components/shared/ui";
import { ReasonBadge } from "@/components/shared/ui/status";
import { ActionsMenu, DateRangeInput, MapLink, MultiSelect, PageSizeSelect, SortTh, useSort } from "@/components/admin-portal/attendance/controls";
import { ReasonSummary } from "@/components/admin-portal/attendance/ReasonSummary";
import { addDays, compare, downloadCsv, inRange, istDate } from "@/components/admin-portal/attendance/utils";
import { cn } from "@/lib/cn";
import { fmtDate, fmtTime, humanize } from "@/lib/format";
import { LoadState } from "@/components/admin-portal/PageNotice";
import { listBlockedAttempts, listUsers, type BlockedRow } from "@/lib/admin-portal/api";
import { useDeptScope } from "@/lib/admin-portal/dept-scope";
import { useToday } from "@/lib/today";
import { useAsync } from "@/lib/use-async";
import type { BlockReason } from "@/lib/types";

type BlockedAttempt = BlockedRow;

const ALL_REASONS: BlockReason[] = [
  "LOCATION_OFF",
  "PERMISSION_DENIED",
  "MOCK_LOCATION",
  "STALE_LOCATION",
  "LOW_ACCURACY",
  "OUTSIDE_GEOFENCE",
  "OUTSIDE_SHIFT_WINDOW",
  "DEVICE_NOT_APPROVED",
  "DEVICE_COMPROMISED",
  "ALREADY_CHECKED_IN",
  "NOT_CHECKED_IN",
  "SELFIE_REQUIRED",
  "SELFIE_INVALID",
];

type SortKey = "time" | "employee" | "reason";
const SORT_VALUE: Record<SortKey, (b: BlockedAttempt) => string> = {
  time: (b) => b.serverTime,
  employee: (b) => b.user.fullName,
  reason: (b) => b.reason,
};


/** W6 — Blocked attempts: punches the server or app refused, with reason summary and details JSON. */
export default function BlockedAttemptsPage() {
  const TODAY = useToday();
  const DEFAULT_FROM = TODAY ? addDays(TODAY, -6) : "";
  const [fromState, setFrom] = useState<string | null>(null);
  const [toState, setTo] = useState<string | null>(null);
  const from = fromState ?? DEFAULT_FROM;
  const to = toState ?? TODAY;
  // The range is fetched from the server; reason, employee, source and search filter it here.
  const { data, error, loading, reload } = useAsync(
    () => (from && to ? listBlockedAttempts({ from, to }) : new Promise<BlockedAttempt[]>(() => {})),
    [from, to],
  );
  const blockedAttempts = useMemo(() => data ?? [], [data]);
  const { data: allUsers } = useAsync(listUsers, []);
  const [deptId] = useDeptScope(); // top-bar department filter
  const deptOfUser = useMemo(() => new Map((allUsers ?? []).map((u) => [u.id, u.departmentId])), [allUsers]);
  const trackedUsers = useMemo(() => (allUsers ?? []).filter((u) => u.isAttendanceTracked), [allUsers]);
  const [query, setQuery] = useState("");
  const [userId, setUserId] = useState("");
  const [reasons, setReasons] = useState<BlockReason[]>([]);
  const [source, setSource] = useState<"" | "SERVER" | "CLIENT">("");
  const [showFilters, setShowFilters] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [detail, setDetail] = useState<BlockedAttempt | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const { sort, onSort } = useSort<SortKey>("time");

  // Range + employee + source scope (summary cards ignore the reason filter so they stay clickable)
  const scoped = useMemo(() => {
    const q = query.trim().toLowerCase();
    return blockedAttempts.filter((b) => {
      const u = b.user;
      if (!inRange(istDate(b.serverTime), from, to)) return false;
      if (userId && b.userId !== userId) return false;
      if (deptId && deptOfUser.get(b.userId) !== deptId) return false;
      if (source && b.source !== source) return false;
      if (q && !`${u.fullName} ${u.employeeCode} ${b.deviceUid} ${b.deviceModel}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [blockedAttempts, from, to, userId, deptId, deptOfUser, source, query]);

  const counts = useMemo(
    () =>
      ALL_REASONS.map((reason) => ({ reason, count: scoped.filter((b) => b.reason === reason).length }))
        .filter((c) => c.count > 0 || reasons.includes(c.reason))
        .sort((a, b) => b.count - a.count),
    [scoped, reasons],
  );

  const rows = useMemo(() => {
    const get = SORT_VALUE[sort.key];
    return scoped
      .filter((b) => !reasons.length || reasons.includes(b.reason))
      .sort((a, b) => (sort.dir === "asc" ? 1 : -1) * compare(get(a), get(b)));
  }, [scoped, reasons, sort]);

  const pageRows = rows.slice((page - 1) * pageSize, page * pageSize);
  const allOnPage = pageRows.length > 0 && pageRows.every((r) => selected.has(r.id));
  const togglePage = () => {
    const next = new Set(selected);
    pageRows.forEach((r) => (allOnPage ? next.delete(r.id) : next.add(r.id)));
    setSelected(next);
  };
  const toggleRow = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };

  const toggleReason = (r: BlockReason) => {
    setReasons(reasons.includes(r) ? reasons.filter((x) => x !== r) : [...reasons, r]);
    setPage(1);
  };
  const reset = () => {
    setFrom(null);
    setTo(null);
    setQuery("");
    setUserId("");
    setReasons([]);
    setSource("");
    setPage(1);
  };
  const filtersActive = query || userId || reasons.length || source || from !== DEFAULT_FROM || to !== TODAY;

  const exportRows = (list: BlockedAttempt[]) =>
    downloadCsv(
      `blocked_attempts_${from}_${to}.csv`,
      ["Server time", "Employee code", "Employee", "Attempt", "Reason", "Nearest site", "Distance (m)", "Accuracy (m)", "Latitude", "Longitude", "Device UID", "Device model", "Mocked", "Rooted", "Source"],
      list.map((b) => {
        const u = b.user;
        return [
          b.serverTime,
          u.employeeCode,
          u.fullName,
          humanize(b.attemptType),
          b.reason,
          b.nearestSiteName,
          b.distanceFromSiteM,
          b.accuracyM,
          b.location?.lat,
          b.location?.lng,
          b.deviceUid,
          b.deviceModel,
          b.isMocked ? "Yes" : "No",
          b.isRooted ? "Yes" : "No",
          b.source,
        ];
      }),
    );

  return (
    <>
      <PageHeader
        title="Blocked attempts"
        subtitle="Check-ins and check-outs refused by the app or the server"
        breadcrumbs={[{ label: "Attendance", href: "/attendance" }, { label: "Blocked attempts" }]}
      />

      {!data && <LoadState loading={loading || !TODAY} error={error} onRetry={reload} label="blocked attempts" />}

      <ReasonSummary counts={counts} selected={reasons} onToggle={toggleReason} total={scoped.length} />

      <Card className="mt-6">
        {/* Toolbar (layout after the reference: actions, date range | export, filter) */}
        <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-4">
          <ActionsMenu
            label={selected.size ? `Actions · ${selected.size}` : "Actions"}
            items={[
              { label: <><Download size={14} /> Export selected</>, onClick: () => exportRows(blockedAttempts.filter((b) => selected.has(b.id))), disabled: !selected.size },
              { label: <><Check size={14} /> Select all {rows.length} results</>, onClick: () => setSelected(new Set(rows.map((r) => r.id))) },
              { label: <><X size={14} /> Clear selection</>, onClick: () => setSelected(new Set()), disabled: !selected.size },
            ]}
          />
          <DateRangeInput from={from} to={to} max={TODAY} onChange={(f, t) => { setFrom(f); setTo(t); setPage(1); }} />
          <SearchInput value={query} onChange={(v) => { setQuery(v); setPage(1); }} placeholder="Search employee or device" className="w-60" />
          <div className="ml-auto flex items-center gap-2">
            <Button variant="secondary" onClick={() => exportRows(rows)} disabled={!rows.length}>
              <Download size={16} /> Export
            </Button>
            <Button variant={showFilters ? "primary" : "secondary"} onClick={() => setShowFilters(!showFilters)}>
              <Filter size={16} /> Filter
              {(userId || reasons.length || source) && (
                <span className={cn("rounded-full px-1.5 text-[11px]", showFilters ? "bg-white/20" : "bg-primary-soft text-primary")}>
                  {[userId, source].filter(Boolean).length + reasons.length}
                </span>
              )}
            </Button>
          </div>
        </div>

        {showFilters && (
          <div className="flex flex-wrap items-center gap-3 border-b border-line bg-[#fbfcfe] px-4 py-3">
            <Select value={userId} onChange={(e) => { setUserId(e.target.value); setPage(1); }} className="w-52" aria-label="Employee">
              <option value="">All employees</option>
              {trackedUsers.map((u) => (
                <option key={u.id} value={u.id}>{u.fullName} ({u.employeeCode})</option>
              ))}
            </Select>
            <MultiSelect
              label="Reason"
              allLabel="All reasons"
              options={ALL_REASONS.map((r) => ({ value: r, label: humanize(r) }))}
              value={reasons}
              onChange={(v) => { setReasons(v); setPage(1); }}
            />
            <Select value={source} onChange={(e) => { setSource(e.target.value as "" | "SERVER" | "CLIENT"); setPage(1); }} className="w-40" aria-label="Source">
              <option value="">Any source</option>
              <option value="SERVER">Server</option>
              <option value="CLIENT">Client</option>
            </Select>
            {filtersActive && (
              <Button variant="ghost" size="sm" onClick={reset}>
                <RotateCcw size={14} /> Reset
              </Button>
            )}
            <div className="ml-auto flex items-center gap-2 text-[13px] text-muted">
              {rows.length} attempts
              <PageSizeSelect value={pageSize} onChange={(n) => { setPageSize(n); setPage(1); }} options={[15, 30, 50]} />
            </div>
          </div>
        )}

        {!pageRows.length ? (
          <EmptyState icon={<ShieldCheck size={28} />} title="No blocked attempts" text="Nothing was blocked for this range and these filters." />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th className="w-10 pr-0">
                  <input type="checkbox" aria-label="Select page" checked={allOnPage} onChange={togglePage} className="h-4 w-4 accent-[#2864c5]" />
                </Th>
                <SortTh label="Time" sortKey="time" sort={sort} onSort={onSort} />
                <SortTh label="Employee" sortKey="employee" sort={sort} onSort={onSort} />
                <Th>Attempt</Th>
                <SortTh label="Reason" sortKey="reason" sort={sort} onSort={onSort} />
                <Th>Nearest site</Th>
                <Th>Distance (m)</Th>
                <Th>Accuracy (m)</Th>
                <Th>Lat, Lng</Th>
                <Th>Device</Th>
                <Th>Mocked</Th>
                <Th>Rooted</Th>
                <Th>Source</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((b) => {
                const u = b.user;
                const on = selected.has(b.id);
                return (
                  <Tr key={b.id} className={on ? "bg-primary-soft/50 hover:bg-primary-soft/60" : ""}>
                    <Td className="pr-0">
                      <input type="checkbox" aria-label={`Select attempt ${b.id}`} checked={on} onChange={() => toggleRow(b.id)} className="h-4 w-4 accent-[#2864c5]" />
                    </Td>
                    <Td>
                      <span className="font-medium">{fmtTime(b.serverTime)}</span>
                      <span className="block text-[12px] text-muted">{fmtDate(istDate(b.serverTime))}</span>
                    </Td>
                    <Td>
                      <PersonCell name={u.fullName} sub={u.employeeCode} size={30} href={`/users/${u.id}`} />
                    </Td>
                    <Td>
                      <Badge tone={b.attemptType === "CHECK_IN" ? "green" : "navy"}>{b.attemptType === "CHECK_IN" ? "Check-in" : "Check-out"}</Badge>
                    </Td>
                    <Td>
                      <ReasonBadge reason={b.reason} />
                    </Td>
                    <Td className="text-muted">{b.nearestSiteName ?? "–"}</Td>
                    <Td>{b.distanceFromSiteM != null ? b.distanceFromSiteM.toLocaleString("en-IN") : "–"}</Td>
                    <Td>{b.accuracyM ?? "–"}</Td>
                    <Td>{b.location ? <MapLink lat={b.location.lat} lng={b.location.lng} /> : <span className="text-subtle">–</span>}</Td>
                    <Td>
                      <span className="font-medium">{b.deviceModel}</span>
                      <span className="block font-mono text-[11.5px] text-muted">{b.deviceUid}</span>
                    </Td>
                    <Td><YesNo value={b.isMocked} /></Td>
                    <Td><YesNo value={b.isRooted} /></Td>
                    <Td>
                      <Badge tone={b.source === "SERVER" ? "blue" : "grey"}>{humanize(b.source)}</Badge>
                    </Td>
                    <Td className="text-right">
                      <Button variant="secondary" size="sm" onClick={() => setDetail(b)}>
                        <Braces size={14} /> View details
                      </Button>
                    </Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
        )}
        <Pagination page={page} pageSize={pageSize} total={rows.length} onPage={setPage} />
      </Card>

      <Modal
        open={!!detail}
        onClose={() => setDetail(null)}
        width={600}
        title="Blocked attempt details"
        subtitle={detail ? `${detail.user.fullName} · ${fmtTime(detail.serverTime)}, ${fmtDate(istDate(detail.serverTime))}` : undefined}
        footer={<Button variant="secondary" onClick={() => setDetail(null)}>Close</Button>}
      >
        {detail && (
          <div className="space-y-4">
            <div className="divide-y divide-line">
              <KeyValue label="Reason" value={<ReasonBadge reason={detail.reason} />} />
              <KeyValue label="Attempt" value={humanize(detail.attemptType)} />
              <KeyValue label="Source" value={humanize(detail.source)} />
              <KeyValue label="Device" value={`${detail.deviceModel} · ${detail.deviceUid}`} />
            </div>
            <div>
              <p className="mb-1.5 flex items-center gap-1.5 text-[13px] font-medium text-ink">
                <FileJson size={15} className="text-subtle" /> details
              </p>
              <pre className="max-h-72 overflow-auto rounded-[var(--radius-control)] bg-navy p-4 font-mono text-[12.5px] leading-5 text-white">
                {JSON.stringify(detail.details, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}

function YesNo({ value }: { value: boolean }) {
  return value ? <Badge tone="red">Yes</Badge> : <span className="text-subtle">No</span>;
}
