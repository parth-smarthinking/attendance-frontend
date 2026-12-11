"use client";

import { useMemo, useState } from "react";
import { CalendarCheck2, CalendarClock, CalendarX2, Check, Eye, Hourglass, Paperclip, RotateCcw, X } from "lucide-react";

import { DateRangeInput, PageSizeSelect, SortTh, useSort } from "@/components/admin-portal/attendance/controls";
import { LeaveRequestModal, type LeaveModalMode } from "@/components/admin-portal/leaves/LeaveRequestModal";
import { fmtDays, fmtHalfDay } from "@/components/admin-portal/leaves/leave-utils";
import { errorNotice, LoadState, PageNotice, type Notice } from "@/components/admin-portal/PageNotice";
import { PageHeader } from "@/components/shared/layout/PageHeader";
import { Button, Card, EmptyState, KpiCard, Pagination, PersonCell, SearchInput, Select, Table, Tabs, Td, Th, Tr } from "@/components/shared/ui";
import { LeaveStatusBadge } from "@/components/shared/ui/status";
import {
  coversDay,
  decideLeaveRequest,
  leaveToday,
  listLeaveRequests,
  loadLeaveFilters,
  type LeaveRequestRow,
} from "@/lib/admin-portal/leave-requests";
import { businessToday, fmtDate, fmtDateTime } from "@/lib/format";
import type { LeaveRequestStatus } from "@/lib/types";
import { useAsync } from "@/lib/use-async";
import { useDeptScope } from "@/lib/admin-portal/dept-scope";

async function loadLeaveRequests() {
  const [requests, filters] = await Promise.all([listLeaveRequests(), loadLeaveFilters()]);
  return { requests, ...filters };
}

type Tab = Exclude<LeaveRequestStatus, "CANCELLED"> | "ALL";
type SortKey = "applied" | "employee" | "from" | "days";

/** Business month (YYYY-MM, IST) of a timestamp. */
const monthOf = (iso: string | null) => (iso ? businessToday(new Date(iso)).slice(0, 7) : "");

/** W18 — Leave requests queue (default tab PENDING). Approve / reject with a remark. */
export default function LeaveRequestsPage() {
  const { data, error, loading, reload } = useAsync(loadLeaveRequests, []);
  const today = leaveToday();
  const month = today.slice(0, 7);
  const list = useMemo(() => data?.requests ?? [], [data]);
  const [tab, setTab] = useState<Tab>("PENDING");
  const [query, setQuery] = useState("");
  const [deptId, setDeptId] = useDeptScope(); // shared with the top-bar department filter
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [attachment, setAttachment] = useState("");
  const { sort, onSort } = useSort<SortKey>("applied");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [target, setTarget] = useState<{ mode: LeaveModalMode; request: LeaveRequestRow } | null>(null);
  const [typeId, setTypeId] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  /** Wrap a setter so changing a filter goes back to page 1. */
  const p1 =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setPage(1);
    };

  const leaveTypes = useMemo(() => [...new Map(list.map((r) => [r.leaveType.id, r.leaveType])).values()].sort((a, b) => a.name.localeCompare(b.name)), [list]);
  const filtered = list.filter((r) => {
    const q = query.trim().toLowerCase();
    return (
      (!deptId || r.department?.id === deptId) &&
      (!typeId || r.leaveType.id === typeId) &&
      (!attachment || (attachment === "with" ? !!r.attachment : !r.attachment)) &&
      // Leave that overlaps the chosen range.
      (!from || r.toDate >= from) &&
      (!to || r.fromDate <= to) &&
      (!q || `${r.user.fullName} ${r.user.employeeCode} ${r.reason}`.toLowerCase().includes(q))
    );
  });
  const counts = {
    PENDING: filtered.filter((r) => r.status === "PENDING").length,
    APPROVED: filtered.filter((r) => r.status === "APPROVED").length,
    REJECTED: filtered.filter((r) => r.status === "REJECTED").length,
    ALL: filtered.length,
  };

  const rows = filtered
    .filter((r) => tab === "ALL" || r.status === tab)
    .sort((a, b) => {
      const r =
        sort.key === "days"
          ? a.days - b.days
          : sort.key === "employee"
            ? a.user.fullName.localeCompare(b.user.fullName)
            : sort.key === "from"
              ? a.fromDate.localeCompare(b.fromDate)
              : a.appliedAt.localeCompare(b.appliedAt);
      return sort.dir === "asc" ? r : -r;
    });
  const pageRows = rows.slice((page - 1) * pageSize, page * pageSize);
  const filtersActive = !!(deptId || typeId || from || to || attachment || query);

  const kpi = {
    pending: list.filter((r) => r.status === "PENDING").length,
    onLeaveToday: list.filter((r) => r.status === "APPROVED" && coversDay(r, today)).length,
    approved: list.filter((r) => r.status === "APPROVED" && monthOf(r.decidedAt) === month).length,
    rejected: list.filter((r) => r.status === "REJECTED" && monthOf(r.decidedAt) === month).length,
  };

  const reset = () => {
    setQuery("");
    setDeptId("");
    setTypeId("");
    setFrom("");
    setTo("");
    setAttachment("");
    setPage(1);
  };

  const showTab = (t: Tab) => {
    setTab(t);
    setPage(1);
  };

  /** POST /leave-requests/:id/approve | reject */
  const confirm = async (remark: string) => {
    if (!target || target.mode === "view") return;
    const { mode, request } = target;
    setBusy(true);
    try {
      await decideLeaveRequest(request.id, mode, remark);
      setNotice({
        tone: "success",
        text: `Leave of ${request.user.fullName} (${fmtDays(request.days)}) was ${mode === "approve" ? "approved" : "rejected"}.`,
      });
      reload();
    } catch (e) {
      setNotice(errorNotice(e, "Couldn't update the leave request."));
    } finally {
      setTarget(null);
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Leave requests" subtitle="Review leave applied by employees. Approved leave is deducted from their balance." breadcrumbs={[{ label: "Leave requests" }]} />

      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <KpiCard label="Pending" value={kpi.pending} sub="Waiting for a decision" icon={<Hourglass size={18} />} tone="amber" active={tab === "PENDING"} onClick={() => showTab("PENDING")} />
        <KpiCard label="On leave today" value={kpi.onLeaveToday} sub={fmtDate(today)} icon={<CalendarClock size={18} />} tone="blue" />
        <KpiCard label="Approved" value={kpi.approved} sub="Decided this month" icon={<CalendarCheck2 size={18} />} tone="green" active={tab === "APPROVED"} onClick={() => showTab("APPROVED")} />
        <KpiCard label="Rejected" value={kpi.rejected} sub="Decided this month" icon={<CalendarX2 size={18} />} tone="red" active={tab === "REJECTED"} onClick={() => showTab("REJECTED")} />
      </div>

      <Card>
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line px-5 pt-3">
          <Tabs
            className="border-b-0"
            value={tab}
            onChange={showTab}
            tabs={[
              { value: "PENDING", label: "Pending", count: counts.PENDING },
              { value: "APPROVED", label: "Approved", count: counts.APPROVED },
              { value: "REJECTED", label: "Rejected", count: counts.REJECTED },
              { value: "ALL", label: "All requests", count: counts.ALL },
            ]}
          />
          <div className="pb-2.5">
            <SearchInput value={query} onChange={p1(setQuery)} placeholder="Search employee, code or reason" className="w-72" />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-b border-line bg-[#fafbfd] px-5 py-3">
          <DateRangeInput from={from} to={to} onChange={(f, t) => { setFrom(f); setTo(t); setPage(1); }} />
          <Select value={deptId} onChange={(e) => p1(setDeptId)(e.target.value)} className="w-48" aria-label="Department">
            <option value="">All departments</option>
            {data?.departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </Select>
          <Select value={typeId} onChange={(e) => p1(setTypeId)(e.target.value)} className="w-44" aria-label="Leave type">
            <option value="">All leave types</option>
            {leaveTypes.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </Select>
          <Select value={attachment} onChange={(e) => p1(setAttachment)(e.target.value)} className="w-44" aria-label="Attachment">
            <option value="">Any attachment</option>
            <option value="with">With attachment</option>
            <option value="without">Without attachment</option>
          </Select>
          {filtersActive && (
            <Button variant="ghost" size="sm" onClick={reset}>
              <RotateCcw size={14} /> Reset
            </Button>
          )}
          <div className="ml-auto flex items-center gap-2 text-[13px] text-muted">
            {rows.length} {rows.length === 1 ? "request" : "requests"}
            <PageSizeSelect value={pageSize} onChange={(n) => { setPageSize(n); setPage(1); }} />
          </div>
        </div>

        <PageNotice notice={notice} onDismiss={() => setNotice(null)} className="mb-0 rounded-none border-x-0 border-t-0" />

        {!data && (
          <div className="p-4">
            <LoadState loading={loading} error={error} onRetry={reload} label="leave requests" />
          </div>
        )}

        {data && (
          <>
            <Table>
              <thead>
                <tr>
                  <SortTh label="Applied on" sortKey="applied" sort={sort} onSort={onSort} />
                  <Th>Emp code</Th>
                  <SortTh label="Name" sortKey="employee" sort={sort} onSort={onSort} />
                  <Th>Department</Th>
                  <Th>Type</Th>
                  <SortTh label="From" sortKey="from" sort={sort} onSort={onSort} />
                  <Th>To</Th>
                  <SortTh label="Days" sortKey="days" sort={sort} onSort={onSort} />
                  <Th>Half-day</Th>
                  <Th>Reason</Th>
                  <Th>Attachment</Th>
                  <Th>Status</Th>
                  <Th>Approver</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {pageRows.map((r) => {
                  const pending = r.status === "PENDING";
                  return (
                    <Tr key={r.id}>
                      <Td className="text-muted">{fmtDateTime(r.appliedAt)}</Td>
                      <Td className="font-mono text-[12.5px] text-muted">{r.user.employeeCode}</Td>
                      <Td>
                        <PersonCell name={r.user.fullName} href={`/users/${r.user.id}`} size={30} />
                      </Td>
                      <Td className="text-muted">{r.department?.name ?? "–"}</Td>
                      <Td>
                        <span className="whitespace-nowrap rounded-[6px] bg-primary-soft px-2 py-0.5 text-[12.5px] font-medium text-primary" title={r.leaveType.name}>
                          {r.leaveType.name}
                        </span>
                      </Td>
                      <Td>{fmtDate(r.fromDate)}</Td>
                      <Td>{fmtDate(r.toDate)}</Td>
                      <Td className="font-medium">{r.days}</Td>
                      <Td className={r.halfDay ? "" : "text-subtle"}>{fmtHalfDay(r.halfDay)}</Td>
                      <Td>
                        <span className="block max-w-[220px] truncate text-muted" title={r.reason}>
                          {r.reason}
                        </span>
                      </Td>
                      <Td>
                        {r.attachment ? (
                          <button
                            type="button"
                            onClick={() => setTarget({ mode: "view", request: r })}
                            title={r.attachment.fileName}
                            className="inline-flex max-w-[160px] items-center gap-1.5 text-[13px] font-medium text-primary hover:underline"
                          >
                            <Paperclip size={14} className="shrink-0" />
                            <span className="truncate">{r.attachment.fileName}</span>
                          </button>
                        ) : (
                          <span className="text-subtle">–</span>
                        )}
                      </Td>
                      <Td>
                        <LeaveStatusBadge status={r.status} />
                        {r.remark && !pending && (
                          <span className="mt-0.5 block max-w-[180px] truncate text-[12px] text-muted" title={r.remark}>
                            {r.remark}
                          </span>
                        )}
                      </Td>
                      <Td>
                        {r.approver ? (
                          <span>
                            <span className="font-medium">{r.approver}</span>
                            <span className="block text-[12px] text-muted">{fmtDateTime(r.decidedAt)}</span>
                          </span>
                        ) : pending ? (
                          <span className="text-[12.5px] text-muted">Awaiting decision</span>
                        ) : (
                          <span className="text-subtle">–</span>
                        )}
                      </Td>
                      <Td className="text-right">
                        <span className="inline-flex items-center gap-1.5">
                          <Button variant="secondary" size="sm" onClick={() => setTarget({ mode: "view", request: r })} aria-label={`View leave request of ${r.user.fullName}`}>
                            <Eye size={14} /> View
                          </Button>
                          {pending && (
                            <>
                              <Button variant="success" size="sm" onClick={() => setTarget({ mode: "approve", request: r })}>
                                <Check size={14} /> Approve
                              </Button>
                              <Button variant="secondary" size="sm" className="text-danger hover:text-danger" onClick={() => setTarget({ mode: "reject", request: r })}>
                                <X size={14} /> Reject
                              </Button>
                            </>
                          )}
                        </span>
                      </Td>
                    </Tr>
                  );
                })}
                {!pageRows.length && (
                  <tr>
                    <Td colSpan={14}>
                      <EmptyState
                        icon={<CalendarCheck2 size={28} />}
                        title={tab === "PENDING" && !filtersActive ? "No pending leave requests" : "No leave requests match"}
                        text={tab === "PENDING" && !filtersActive ? "New leave applications waiting for approval appear here." : "Try another tab, filter or search."}
                      />
                    </Td>
                  </tr>
                )}
              </tbody>
            </Table>
            <Pagination page={page} pageSize={pageSize} total={rows.length} onPage={setPage} />
          </>
        )}
      </Card>

      <LeaveRequestModal
        target={target}
        onClose={() => setTarget(null)}
        onMode={(mode) => setTarget((t) => (t ? { mode, request: t.request } : t))}
        onConfirm={confirm}
        busy={busy}
      />
    </>
  );
}
