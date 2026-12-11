"use client";

import Link from "next/link";
import { Fragment, useMemo, useState, type ReactNode } from "react";
import { CalendarSearch, Columns3, Download, Eye, GanttChart, List, PencilLine, RotateCcw } from "lucide-react";

import { PageHeader } from "@/components/shared/layout/PageHeader";
import {
  Button,
  Card,
  CardHeader,
  EmptyState,
  LinkButton,
  Pagination,
  PersonCell,
  Segmented,
  Select,
  SearchInput,
  Table,
  Td,
  Th,
  Tr,
} from "@/components/shared/ui";
import { STATUS_META, StatusBadge } from "@/components/shared/ui/status";
import { DayFlags } from "@/components/admin-portal/attendance/DayFlags";
import { DayTimeline } from "@/components/admin-portal/attendance/DayTimeline";
import { DateRangeInput, FilterChip, MultiSelect, PageSizeSelect, SortTh, useSort } from "@/components/admin-portal/attendance/controls";
import { compare, inRange } from "@/components/admin-portal/attendance/utils";
import { fmtDate, fmtMinutes, fmtTime } from "@/lib/format";
import { LoadState } from "@/components/admin-portal/PageNotice";
import { downloadFile, listAttendance, listUsers, type DayRow } from "@/lib/admin-portal/api";
import { useRefData } from "@/lib/admin-portal/ref-data";
import { errorMessage } from "@/lib/api";
import { useToday } from "@/lib/today";
import { useAsync } from "@/lib/use-async";
import type { AttendanceStatus } from "@/lib/types";
import { useDeptScope } from "@/lib/admin-portal/dept-scope";

type AttendanceDay = DayRow;

type Col =
  | "date"
  | "code"
  | "name"
  | "department"
  | "shift"
  | "checkIn"
  | "checkOut"
  | "inSite"
  | "outSite"
  | "worked"
  | "late"
  | "early"
  | "status"
  | "flags";

const COLUMNS: { key: Col; label: string; sortable?: boolean }[] = [
  { key: "date", label: "Date", sortable: true },
  { key: "code", label: "Emp. code", sortable: true },
  { key: "name", label: "Employee", sortable: true },
  { key: "department", label: "Department" },
  { key: "shift", label: "Shift" },
  { key: "checkIn", label: "Check-in", sortable: true },
  { key: "checkOut", label: "Check-out", sortable: true },
  { key: "inSite", label: "In site" },
  { key: "outSite", label: "Out site" },
  { key: "worked", label: "Worked", sortable: true },
  { key: "late", label: "Late min", sortable: true },
  { key: "early", label: "Early exit min" },
  { key: "status", label: "Status", sortable: true },
  { key: "flags", label: "Flags" },
];
type SortKey = "date" | "code" | "name" | "checkIn" | "checkOut" | "worked" | "late" | "status";

const SORT_VALUE: Record<SortKey, (d: AttendanceDay) => string | number | null> = {
  date: (d) => d.date,
  code: (d) => d.user.employeeCode,
  name: (d) => d.user.fullName,
  checkIn: (d) => d.checkInAt,
  checkOut: (d) => d.checkOutAt,
  worked: (d) => d.workedMinutes,
  late: (d) => d.lateMinutes,
  status: (d) => STATUS_META[d.status].label,
};

const STATUS_OPTIONS = (Object.keys(STATUS_META) as AttendanceStatus[]).map((s) => ({ value: s, label: STATUS_META[s].label }));

/** W3 — Attendance list: filters, column selector, CSV download, list / timeline views. */
export default function AttendanceListPage() {
  const [view, setView] = useState<"list" | "timeline">("list");
  const TODAY = useToday();
  const [fromState, setFrom] = useState<string | null>(null);
  const [toState, setTo] = useState<string | null>(null);
  const from = fromState ?? TODAY;
  const to = toState ?? TODAY;
  const { data, error, loading, reload } = useAsync(
    () => (from && to ? listAttendance({ from, to }) : new Promise<AttendanceDay[]>(() => {})),
    [from, to],
  );
  const attendanceDays = useMemo(() => data ?? [], [data]);
  const { departments, sites } = useRefData();
  const { data: allUsers } = useAsync(listUsers, []);
  const trackedUsers = useMemo(() => (allUsers ?? []).filter((u) => u.isAttendanceTracked), [allUsers]);
  const [exportError, setExportError] = useState("");
  const [query, setQuery] = useState("");
  const [userId, setUserId] = useState("");
  const [deptId, setDeptId] = useDeptScope(); // shared with the top-bar department filter
  const [siteId, setSiteId] = useState("");
  const [statuses, setStatuses] = useState<AttendanceStatus[]>([]);
  const [lateOnly, setLateOnly] = useState(false);
  const [autoOnly, setAutoOnly] = useState(false);
  const [editedOnly, setEditedOnly] = useState(false);
  const [cols, setCols] = useState<Col[]>(COLUMNS.filter((c) => c.key !== "early" && c.key !== "outSite").map((c) => c.key));
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const { sort, onSort } = useSort<SortKey>("date");

  const reset = (fn: () => void) => () => {
    fn();
    setPage(1);
  };

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = attendanceDays.filter((d) => {
      const u = d.user;
      if (!inRange(d.date, from, to)) return false;
      if (userId && d.userId !== userId) return false;
      if (deptId && d.departmentId !== deptId) return false;
      if (siteId && d.checkInSiteId !== siteId && d.checkOutSiteId !== siteId) return false;
      if (statuses.length && !statuses.includes(d.status)) return false;
      if (lateOnly && !d.isLate) return false;
      if (autoOnly && !d.isAutoCheckout) return false;
      if (editedOnly && !d.isManuallyEdited) return false;
      if (q && !`${u.fullName} ${u.employeeCode}`.toLowerCase().includes(q)) return false;
      return true;
    });
    const get = SORT_VALUE[sort.key];
    return filtered.sort((a, b) => {
      const c = compare(get(a), get(b)) || compare(a.user.fullName, b.user.fullName);
      return sort.dir === "asc" ? c : -c;
    });
  }, [attendanceDays, from, to, query, userId, deptId, siteId, statuses, lateOnly, autoOnly, editedOnly, sort]);

  const pageRows = rows.slice((page - 1) * pageSize, page * pageSize);
  const visible = COLUMNS.filter((c) => cols.includes(c.key));
  const filtersActive = userId || deptId || siteId || statuses.length || lateOnly || autoOnly || editedOnly || query || from !== TODAY || to !== TODAY;

  const clearAll = () => {
    setFrom(null);
    setTo(null);
    setQuery("");
    setUserId("");
    setDeptId("");
    setSiteId("");
    setStatuses([]);
    setLateOnly(false);
    setAutoOnly(false);
    setEditedOnly(false);
    setPage(1);
  };

  /** GET /attendance/export: the server builds the Excel file for the same range and filters. */
  const exportCsv = async () => {
    setExportError("");
    try {
      await downloadFile("/attendance/export", `attendance_${from}_${to}.xlsx`, {
        from,
        to,
        user_id: userId || undefined,
        department_id: deptId || undefined,
        site_id: siteId || undefined,
        status: statuses.length ? statuses.join(",") : undefined,
        is_late: lateOnly || undefined,
        is_auto_checkout: autoOnly || undefined,
        is_manually_edited: editedOnly || undefined,
        search: query.trim() || undefined,
      });
    } catch (e) {
      setExportError(errorMessage(e, "Couldn't export attendance."));
    }
  };

  return (
    <>
      <PageHeader
        title="Attendance"
        subtitle="Daily attendance records for all tracked employees"
        breadcrumbs={[{ label: "Attendance" }]}
        actions={
          <>
            <Segmented
              value={view}
              onChange={setView}
              options={[
                { value: "list", label: <><List size={15} /> List</> },
                { value: "timeline", label: <><GanttChart size={15} /> Timeline</> },
              ]}
            />
            <Button onClick={exportCsv} disabled={!rows.length}>
              <Download size={16} /> Download CSV
            </Button>
          </>
        }
      />

      {exportError && <p role="alert" className="mb-3 text-[13px] text-danger">{exportError}</p>}
      {!data && <LoadState loading={loading || !TODAY} error={error} onRetry={reload} label="attendance" />}

      <Card>
        {/* Filters */}
        <div className="space-y-3 border-b border-line px-4 py-4">
          <div className="flex flex-wrap items-center gap-3">
            <DateRangeInput
              from={from}
              to={to}
              max={TODAY}
              onChange={(f, t) => {
                setFrom(f);
                setTo(t);
                setPage(1);
              }}
            />
            <SearchInput value={query} onChange={(v) => { setQuery(v); setPage(1); }} placeholder="Search name or code" className="w-56" />
            <Select value={userId} onChange={(e) => { setUserId(e.target.value); setPage(1); }} className="w-48" aria-label="Employee">
              <option value="">All employees</option>
              {trackedUsers.map((u) => (
                <option key={u.id} value={u.id}>{u.fullName} ({u.employeeCode})</option>
              ))}
            </Select>
            <Select value={deptId} onChange={(e) => { setDeptId(e.target.value); setPage(1); }} className="w-44" aria-label="Department">
              <option value="">All departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </Select>
            <Select value={siteId} onChange={(e) => { setSiteId(e.target.value); setPage(1); }} className="w-44" aria-label="Site">
              <option value="">All sites</option>
              {sites.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </Select>
            <MultiSelect label="Status" allLabel="All statuses" options={STATUS_OPTIONS} value={statuses} onChange={(v) => { setStatuses(v); setPage(1); }} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <FilterChip active={lateOnly} onClick={reset(() => setLateOnly(!lateOnly))}>Late only</FilterChip>
            <FilterChip active={autoOnly} onClick={reset(() => setAutoOnly(!autoOnly))}>Auto check-out only</FilterChip>
            <FilterChip active={editedOnly} onClick={reset(() => setEditedOnly(!editedOnly))}>Manually edited only</FilterChip>
            {filtersActive && (
              <Button variant="ghost" size="sm" onClick={clearAll}>
                <RotateCcw size={14} /> Reset filters
              </Button>
            )}
          </div>
        </div>

        <CardHeader
          title={view === "list" ? "Attendance history" : "Attendance timeline"}
          subtitle={`${rows.length} records · ${from === to ? fmtDate(from) : `${fmtDate(from)} – ${fmtDate(to)}`}`}
          actions={
            <>
              {view === "list" && (
                <MultiSelect
                  label="Columns"
                  icon={<Columns3 size={15} className="text-subtle" />}
                  align="right"
                  options={COLUMNS.map((c) => ({ value: c.key, label: c.label }))}
                  value={cols}
                  onChange={(v) => setCols(v.length ? v : cols)}
                />
              )}
              <PageSizeSelect value={pageSize} onChange={(n) => { setPageSize(n); setPage(1); }} />
            </>
          }
        />

        {!pageRows.length ? (
          <EmptyState icon={<CalendarSearch size={28} />} title="No attendance records" text="Try a wider date range or fewer filters." />
        ) : view === "timeline" ? (
          <DayTimeline days={pageRows} showDate={from !== to} />
        ) : (
          <Table>
            <thead>
              <tr>
                {visible.map((c) =>
                  c.sortable ? (
                    <SortTh key={c.key} label={c.label} sortKey={c.key as SortKey} sort={sort} onSort={onSort} />
                  ) : (
                    <Th key={c.key}>{c.label}</Th>
                  ),
                )}
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((d) => (
                <Row key={d.id} day={d} cols={cols} />
              ))}
            </tbody>
          </Table>
        )}
        <Pagination page={page} pageSize={pageSize} total={rows.length} onPage={setPage} />
      </Card>
    </>
  );
}

function Row({ day: d, cols }: { day: AttendanceDay; cols: Col[] }) {
  const { shiftById } = useRefData();
  const u = d.user;
  const shift = shiftById(d.shiftId);
  const late = d.isLate;
  const cell: Record<Col, ReactNode> = {
    date: <Td>{fmtDate(d.date)}</Td>,
    code: <Td className="font-mono text-[12.5px] text-muted">{u.employeeCode}</Td>,
    name: (
      <Td>
        <PersonCell name={u.fullName} sub={d.departmentName ?? ""} href={`/attendance/${d.id}`} size={30} />
      </Td>
    ),
    department: <Td className="text-muted">{d.departmentName ?? "–"}</Td>,
    shift: (
      <Td>
        <span className="font-medium">{d.shiftName ?? "–"}</span>
        {shift && <span className="block text-[12px] text-muted">{shift.start}–{shift.end}</span>}
      </Td>
    ),
    checkIn: <Td className={late ? "font-medium text-[#a86a10]" : ""}>{fmtTime(d.checkInAt)}</Td>,
    checkOut: <Td>{fmtTime(d.checkOutAt)}</Td>,
    inSite: <Td className="text-muted">{d.checkInSiteName ?? "–"}</Td>,
    outSite: <Td className="text-muted">{d.checkOutSiteName ?? "–"}</Td>,
    worked: <Td>{fmtMinutes(d.workedMinutes)}</Td>,
    late: <Td className={late ? "text-[#a86a10]" : "text-muted"}>{d.lateMinutes || "–"}</Td>,
    early: <Td className="text-muted">{d.checkOutAt && d.earlyExitMinutes ? d.earlyExitMinutes : "–"}</Td>,
    status: (
      <Td>
        <StatusBadge status={d.status} />
      </Td>
    ),
    flags: (
      <Td>
        <DayFlags day={d} />
      </Td>
    ),
  };
  return (
    <Tr>
      {COLUMNS.filter((c) => cols.includes(c.key)).map((c) => (
        <Fragment key={c.key}>{cell[c.key]}</Fragment>
      ))}
      <Td className="text-right">
        <span className="inline-flex items-center gap-1.5">
          <LinkButton href={`/attendance/${d.id}`} variant="secondary" size="sm">
            <Eye size={14} /> View
          </LinkButton>
          <Link
            href={`/attendance/${d.id}#edit`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] text-muted hover:bg-porcelain hover:text-primary"
            title="Edit (Admin)"
            aria-label="Edit attendance"
          >
            <PencilLine size={15} />
          </Link>
        </span>
      </Td>
    </Tr>
  );
}
