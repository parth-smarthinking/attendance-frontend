"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Check, CheckCheck, CircleX, Clock3, Download, Eye, Filter, Hourglass, RotateCcw, Timer, X } from "lucide-react";

import { PageHeader } from "@/components/shared/layout/PageHeader";
import { Button, Card, EmptyState, KpiCard, Pagination, PersonCell, SearchInput, Select, Table, Tabs, Td, Th, Tr } from "@/components/shared/ui";
import { RequestStatusBadge } from "@/components/shared/ui/status";
import { ActionsMenu, DateRangeInput, PageSizeSelect, SortTh, useSort } from "@/components/admin-portal/attendance/controls";
import { addDays, compare, downloadCsv } from "@/components/admin-portal/attendance/utils";
import { OvertimeDecisionModal, OvertimeDetailModal, type DecisionMode } from "@/components/admin-portal/overtime/OvertimeModals";
import { LoadState, PageNotice, type Notice } from "@/components/admin-portal/PageNotice";
import { decideOvertime, getOvertimeThreshold, listOvertime, listUsers } from "@/lib/admin-portal/api";
import { useRefData } from "@/lib/admin-portal/ref-data";
import { errorMessage } from "@/lib/api";
import { cn } from "@/lib/cn";
import { fmtDate, fmtMinutes } from "@/lib/format";
import { useToday } from "@/lib/today";
import { useAsync } from "@/lib/use-async";
import type { OvertimeRequest, RequestStatus } from "@/lib/types";
import { useDeptScope } from "@/lib/admin-portal/dept-scope";

type StatusTab = Exclude<RequestStatus, "CANCELLED"> | "ALL";
type SortKey = "date" | "code" | "name" | "worked" | "ot";

const SORT_VALUE: Record<SortKey, (o: OvertimeRequest) => string | number> = {
  date: (o) => o.date,
  code: (o) => o.employeeCode,
  name: (o) => o.userName,
  worked: (o) => o.workedMinutes,
  ot: (o) => o.overtimeMinutes,
};

const hours = (min: number) => `${(min / 60).toLocaleString("en-IN", { maximumFractionDigits: 1 })} h`;

/** Phase 2 — Overtime requests (BRD 9.4): approve or reject minutes worked beyond the shift's full day. */
export default function OvertimePage() {
  const TODAY = useToday();
  const DEFAULT_FROM = TODAY ? addDays(TODAY, -13) : "";
  const [fromState, setFrom] = useState<string | null>(null);
  const [toState, setTo] = useState<string | null>(null);
  const from = fromState ?? DEFAULT_FROM;
  const to = toState ?? TODAY;
  // The date range is fetched from the server; status, employee, department, shift and search filter it here.
  const { data, error, loading, reload } = useAsync(
    () => (from && to ? listOvertime({ from, to }) : new Promise<OvertimeRequest[]>(() => {})),
    [from, to],
  );
  const requests = useMemo(() => data ?? [], [data]);
  const { data: allUsers } = useAsync(listUsers, []);
  const trackedUsers = useMemo(() => (allUsers ?? []).filter((u) => u.isAttendanceTracked), [allUsers]);
  const deptOfUser = useMemo(() => new Map((allUsers ?? []).map((u) => [u.id, u.departmentId])), [allUsers]);
  const { data: threshold } = useAsync(getOvertimeThreshold, []);
  const { departments, shifts } = useRefData();
  const shiftOf = (o: OvertimeRequest) => shifts.find((s) => s.name === o.shiftName);
  const [tab, setTab] = useState<StatusTab>("PENDING");
  const [query, setQuery] = useState("");
  const [userId, setUserId] = useState("");
  const [departmentId, setDepartmentId] = useDeptScope(); // shared with the top-bar department filter
  const [shiftName, setShiftName] = useState("");
  const [showFilters, setShowFilters] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [decision, setDecision] = useState<{ mode: DecisionMode; ids: string[]; key: number } | null>(null);
  const [detail, setDetail] = useState<OvertimeRequest | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState(false);
  const { sort, onSort } = useSort<SortKey>("date");

  // Range + employee + department + shift + search (KPI cards and tab counts ignore the status tab)
  const scoped = useMemo(() => {
    const q = query.trim().toLowerCase();
    return requests.filter((o) => {
      if (userId && o.userId !== userId) return false;
      if (departmentId && deptOfUser.get(o.userId) !== departmentId) return false;
      if (shiftName && o.shiftName !== shiftName) return false;
      if (q && !`${o.userName} ${o.employeeCode}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [requests, userId, departmentId, deptOfUser, shiftName, query]);

  const stats = useMemo(() => {
    const by = (s: RequestStatus) => scoped.filter((o) => o.status === s);
    const sum = (list: OvertimeRequest[]) => list.reduce((t, o) => t + o.overtimeMinutes, 0);
    const pending = by("PENDING");
    const approved = by("APPROVED");
    const rejected = by("REJECTED");
    return {
      pending: pending.length,
      pendingMin: sum(pending),
      approved: approved.length,
      approvedMin: sum(approved),
      rejected: rejected.length,
      rejectedMin: sum(rejected),
      total: scoped.length,
      totalMin: sum(scoped),
    };
  }, [scoped]);

  const rows = useMemo(() => {
    const get = SORT_VALUE[sort.key];
    return scoped
      .filter((o) => tab === "ALL" || o.status === tab)
      .sort((a, b) => (sort.dir === "asc" ? 1 : -1) * compare(get(a), get(b)));
  }, [scoped, tab, sort]);

  // Approving the last rows of a page shrinks the list; stay on the last page that exists.
  const currentPage = Math.min(page, Math.max(1, Math.ceil(rows.length / pageSize)));
  const pageRows = rows.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const pendingOnPage = pageRows.filter((r) => r.status === "PENDING");
  const allOnPage = pendingOnPage.length > 0 && pendingOnPage.every((r) => selected.has(r.id));
  const selectedPending = requests.filter((o) => selected.has(o.id) && o.status === "PENDING");

  const togglePage = () => {
    const next = new Set(selected);
    pendingOnPage.forEach((r) => (allOnPage ? next.delete(r.id) : next.add(r.id)));
    setSelected(next);
  };
  const toggleRow = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };

  const goTab = (t: StatusTab) => {
    setTab(t);
    setPage(1);
  };
  const reset = () => {
    setFrom(null);
    setTo(null);
    setQuery("");
    setUserId("");
    setDepartmentId("");
    setShiftName("");
    setPage(1);
  };
  const filtersActive = query || userId || departmentId || shiftName || from !== DEFAULT_FROM || to !== TODAY;

  const openDecision = (mode: DecisionMode, ids: string[]) => setDecision({ mode, ids, key: Date.now() });

  /** POST /overtime-requests/:id/approve | reject, one request at a time; reports any the server refused. */
  const confirmDecision = async (remark: string) => {
    if (!decision || busy) return;
    const { mode, ids } = decision;
    setBusy(true);
    let done = 0;
    const failed: string[] = [];
    for (const id of ids) {
      try {
        await decideOvertime(id, mode, remark || undefined);
        done++;
      } catch (e) {
        const o = requests.find((r) => r.id === id);
        failed.push(`${o ? `${o.userName} (${fmtDate(o.date)})` : "A request"}: ${errorMessage(e)}`);
      }
    }
    setBusy(false);
    setDecision(null);
    setSelected((s) => new Set([...s].filter((id) => !ids.includes(id))));
    const verb = mode === "approve" ? "approved" : "rejected";
    if (!failed.length) setNotice({ tone: "success", text: `${done} overtime request${done === 1 ? "" : "s"} ${verb}.` });
    else
      setNotice({
        tone: "error",
        text: `${done ? `${done} ${verb}. ` : ""}${failed.length} not ${verb}: ${failed.slice(0, 3).join("; ")}${failed.length > 3 ? "; …" : ""}`,
      });
    if (done) reload();
  };

  const exportRows = (list: OvertimeRequest[]) =>
    downloadCsv(
      `overtime_requests_${from}_${to}.csv`,
      ["Date", "Employee code", "Employee", "Department", "Shift", "Worked (min)", "OT (min)", "Status", "Approver", "Remark", "Decided at"],
      list.map((o) => [
        o.date,
        o.employeeCode,
        o.userName,
        departments.find((d) => d.id === deptOfUser.get(o.userId))?.name,
        o.shiftName,
        o.workedMinutes,
        o.overtimeMinutes,
        o.status,
        o.approverName,
        o.approverRemark,
        o.decidedAt,
      ]),
    );

  const decisionRequests = decision ? requests.filter((o) => decision.ids.includes(o.id) && o.status === "PENDING") : [];

  return (
    <>
      <PageHeader
        title="Overtime requests"
        subtitle={`Time worked beyond the shift's full day${threshold != null ? `, over the ${threshold} min threshold` : ""}. Approve to count it as overtime.`}
        breadcrumbs={[{ label: "Workflows" }, { label: "Overtime requests" }]}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Pending"
          value={stats.pending}
          sub={`${hours(stats.pendingMin)} waiting for a decision`}
          icon={<Hourglass size={18} />}
          tone="amber"
          active={tab === "PENDING"}
          onClick={() => goTab("PENDING")}
        />
        <KpiCard
          label="Approved"
          value={stats.approved}
          sub={`${hours(stats.approvedMin)} of overtime counted`}
          icon={<CheckCheck size={18} />}
          tone="green"
          active={tab === "APPROVED"}
          onClick={() => goTab("APPROVED")}
        />
        <KpiCard
          label="Rejected"
          value={stats.rejected}
          sub={`${hours(stats.rejectedMin)} not counted`}
          icon={<CircleX size={18} />}
          tone="red"
          active={tab === "REJECTED"}
          onClick={() => goTab("REJECTED")}
        />
        <KpiCard
          label="All requests"
          value={stats.total}
          sub={`${hours(stats.totalMin)} requested in this range`}
          icon={<Timer size={18} />}
          tone="blue"
          active={tab === "ALL"}
          onClick={() => goTab("ALL")}
        />
      </div>

      <PageNotice notice={notice} onDismiss={() => setNotice(null)} className="mb-0 mt-6" />

      {!data && (
        <div className="mt-6">
          <LoadState loading={loading || !TODAY} error={error} onRetry={reload} label="overtime requests" />
        </div>
      )}

      {data && (
      <Card className="mt-6">
        <Tabs
          className="px-4 pt-3"
          value={tab}
          onChange={goTab}
          tabs={[
            { value: "PENDING", label: "Pending", count: stats.pending },
            { value: "APPROVED", label: "Approved", count: stats.approved },
            { value: "REJECTED", label: "Rejected", count: stats.rejected },
            { value: "ALL", label: "All", count: stats.total },
          ]}
        />

        <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-4">
          <ActionsMenu
            label={selectedPending.length ? `Actions · ${selectedPending.length}` : "Actions"}
            items={[
              { label: <><Check size={14} /> Approve selected</>, onClick: () => openDecision("approve", selectedPending.map((o) => o.id)), disabled: !selectedPending.length },
              { label: <><X size={14} /> Reject selected</>, onClick: () => openDecision("reject", selectedPending.map((o) => o.id)), disabled: !selectedPending.length, danger: true },
              { label: <><Download size={14} /> Export selected</>, onClick: () => exportRows(selectedPending), disabled: !selectedPending.length },
              { label: <><X size={14} /> Clear selection</>, onClick: () => setSelected(new Set()), disabled: !selected.size },
            ]}
          />
          <DateRangeInput from={from} to={to} max={TODAY} onChange={(f, t) => { setFrom(f); setTo(t); setPage(1); setSelected(new Set()); }} />
          <SearchInput value={query} onChange={(v) => { setQuery(v); setPage(1); }} placeholder="Search name or code" className="w-60" />
          <div className="ml-auto flex items-center gap-2">
            {selectedPending.length > 0 && (
              <>
                <Button variant="success" onClick={() => openDecision("approve", selectedPending.map((o) => o.id))}>
                  <Check size={16} /> Approve {selectedPending.length}
                </Button>
                <Button variant="secondary" onClick={() => openDecision("reject", selectedPending.map((o) => o.id))}>
                  <X size={16} /> Reject
                </Button>
              </>
            )}
            <Button variant="secondary" onClick={() => exportRows(rows)} disabled={!rows.length}>
              <Download size={16} /> Export
            </Button>
            <Button variant={showFilters ? "primary" : "secondary"} onClick={() => setShowFilters(!showFilters)}>
              <Filter size={16} /> Filter
              {(userId || departmentId || shiftName) && (
                <span className={cn("rounded-full px-1.5 text-[11px]", showFilters ? "bg-white/20" : "bg-primary-soft text-primary")}>
                  {[userId, departmentId, shiftName].filter(Boolean).length}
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
            <Select value={departmentId} onChange={(e) => { setDepartmentId(e.target.value); setPage(1); }} className="w-48" aria-label="Department">
              <option value="">All departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </Select>
            <Select value={shiftName} onChange={(e) => { setShiftName(e.target.value); setPage(1); }} className="w-40" aria-label="Shift">
              <option value="">All shifts</option>
              {shifts.map((s) => (
                <option key={s.id} value={s.name}>{s.name}</option>
              ))}
            </Select>
            {filtersActive && (
              <Button variant="ghost" size="sm" onClick={reset}>
                <RotateCcw size={14} /> Reset
              </Button>
            )}
            <div className="ml-auto flex items-center gap-2 text-[13px] text-muted">
              {loading && <span>Updating…</span>}
              {rows.length} {rows.length === 1 ? "request" : "requests"}
              <PageSizeSelect value={pageSize} onChange={(n) => { setPageSize(n); setPage(1); }} options={[15, 30, 50]} />
            </div>
          </div>
        )}

        {!pageRows.length ? (
          <EmptyState
            icon={<Clock3 size={28} />}
            title={tab === "PENDING" ? "No pending overtime" : "No overtime requests"}
            text="Nothing matches this range and these filters."
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th className="w-10 pr-0">
                  <input
                    type="checkbox"
                    aria-label="Select pending requests on this page"
                    checked={allOnPage}
                    disabled={!pendingOnPage.length}
                    onChange={togglePage}
                    className="h-4 w-4 accent-[#2864c5] disabled:opacity-40"
                  />
                </Th>
                <SortTh label="Date" sortKey="date" sort={sort} onSort={onSort} />
                <SortTh label="Emp code" sortKey="code" sort={sort} onSort={onSort} />
                <SortTh label="Name" sortKey="name" sort={sort} onSort={onSort} />
                <Th>Shift</Th>
                <SortTh label="Worked hrs" sortKey="worked" sort={sort} onSort={onSort} />
                <SortTh label="OT minutes" sortKey="ot" sort={sort} onSort={onSort} />
                <Th>Status</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((o) => {
                const shift = shiftOf(o);
                const pending = o.status === "PENDING";
                const on = selected.has(o.id);
                const approver = o.approverName;
                return (
                  <Tr key={o.id} className={on ? "bg-primary-soft/50 hover:bg-primary-soft/60" : ""}>
                    <Td className="pr-0">
                      <input
                        type="checkbox"
                        aria-label={`Select overtime of ${o.userName} on ${o.date}`}
                        checked={on}
                        disabled={!pending}
                        onChange={() => toggleRow(o.id)}
                        className="h-4 w-4 accent-[#2864c5] disabled:opacity-30"
                      />
                    </Td>
                    <Td>
                      <Link href={`/attendance/${encodeURIComponent(o.attendanceDayId)}`} className="font-medium hover:text-primary hover:underline">
                        {fmtDate(o.date)}
                      </Link>
                    </Td>
                    <Td className="font-mono text-[12.5px] text-muted">{o.employeeCode}</Td>
                    <Td>
                      <PersonCell name={o.userName} size={30} href={`/users/${o.userId}`} />
                    </Td>
                    <Td>
                      <span className="font-medium">{o.shiftName ?? "–"}</span>
                      {shift && <span className="block text-[12px] text-muted">{shift.start}–{shift.end}</span>}
                    </Td>
                    <Td>
                      <span className="font-medium">{fmtMinutes(o.workedMinutes)}</span>
                      {shift && <span className="block text-[12px] text-muted">Full day {fmtMinutes(shift.fullDayMin)}</span>}
                    </Td>
                    <Td>
                      <span className="font-semibold text-primary">+{o.overtimeMinutes}</span>
                      <span className="block text-[12px] text-muted">{fmtMinutes(o.overtimeMinutes)}</span>
                    </Td>
                    <Td>
                      <RequestStatusBadge status={o.status} />
                      {approver && <span className="mt-0.5 block text-[12px] text-muted">by {approver}</span>}
                    </Td>
                    <Td className="text-right">
                      <div className="inline-flex items-center gap-2">
                        {pending ? (
                          <>
                            <Button variant="success" size="sm" onClick={() => openDecision("approve", [o.id])}>
                              <Check size={14} /> Approve
                            </Button>
                            <Button variant="secondary" size="sm" onClick={() => openDecision("reject", [o.id])}>
                              <X size={14} /> Reject
                            </Button>
                          </>
                        ) : (
                          <Button variant="secondary" size="sm" onClick={() => setDetail(o)}>
                            <Eye size={14} /> View
                          </Button>
                        )}
                      </div>
                    </Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
        )}
        <Pagination page={currentPage} pageSize={pageSize} total={rows.length} onPage={setPage} />
      </Card>
      )}

      <OvertimeDecisionModal
        key={decision?.key ?? 0}
        mode={decision?.mode ?? null}
        requests={decisionRequests}
        shiftOf={shiftOf}
        busy={busy}
        onClose={() => !busy && setDecision(null)}
        onConfirm={confirmDecision}
      />
      <OvertimeDetailModal request={detail} shiftOf={shiftOf} onClose={() => setDetail(null)} />
    </>
  );
}
