"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Check, CheckCheck, CircleX, Clock3, Download, Eye, Filter, Hourglass, RotateCcw, Timer, X } from "lucide-react";

import { PageHeader } from "@/components/shared/layout/PageHeader";
import { Button, Card, EmptyState, KpiCard, Pagination, PersonCell, SearchInput, Select, Table, Tabs, Td, Th, Tr } from "@/components/shared/ui";
import { RequestStatusBadge } from "@/components/shared/ui/status";
import { ActionsMenu, DateRangeInput, PageSizeSelect, SortTh, useSort } from "@/components/admin-portal/attendance/controls";
import { addDays, compare, downloadCsv, inRange } from "@/components/admin-portal/attendance/utils";
import { OvertimeDecisionModal, OvertimeDetailModal, type DecisionMode } from "@/components/admin-portal/overtime/OvertimeModals";
import { cn } from "@/lib/cn";
import { fmtDate, fmtMinutes } from "@/lib/format";
import { departments, shiftById, shifts, TODAY, userById, users } from "@/lib/mock-data";
import { OVERTIME_MIN_THRESHOLD, overtimeRequests } from "@/lib/mock-overtime";
import { getCurrentAdmin } from "@/lib/admin-portal/session";
import { personName } from "@/lib/phase2-people";
import type { OvertimeRequest, RequestStatus } from "@/lib/types";

type StatusTab = Exclude<RequestStatus, "CANCELLED"> | "ALL";
type SortKey = "date" | "code" | "name" | "worked" | "ot";

const SORT_VALUE: Record<SortKey, (o: OvertimeRequest) => string | number> = {
  date: (o) => o.date,
  code: (o) => userById(o.userId)?.employeeCode ?? "",
  name: (o) => userById(o.userId)?.fullName ?? "",
  worked: (o) => o.workedMinutes,
  ot: (o) => o.overtimeMinutes,
};

const DEFAULT_FROM = addDays(TODAY, -13);
const trackedUsers = users.filter((u) => u.isAttendanceTracked);
const hours = (min: number) => `${(min / 60).toLocaleString("en-IN", { maximumFractionDigits: 1 })} h`;

/** Phase 2 — Overtime requests (BRD 9.4): approve or reject minutes worked beyond the shift's full day. */
export default function OvertimePage() {
  const [requests, setRequests] = useState<OvertimeRequest[]>(overtimeRequests);
  const [tab, setTab] = useState<StatusTab>("PENDING");
  const [from, setFrom] = useState(DEFAULT_FROM);
  const [to, setTo] = useState(TODAY);
  const [query, setQuery] = useState("");
  const [userId, setUserId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [shiftId, setShiftId] = useState("");
  const [showFilters, setShowFilters] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [decision, setDecision] = useState<{ mode: DecisionMode; ids: string[]; key: number } | null>(null);
  const [detail, setDetail] = useState<OvertimeRequest | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { sort, onSort } = useSort<SortKey>("date");

  // Range + employee + department + shift + search (KPI cards and tab counts ignore the status tab)
  const scoped = useMemo(() => {
    const q = query.trim().toLowerCase();
    return requests.filter((o) => {
      const u = userById(o.userId);
      if (!u) return false;
      if (!inRange(o.date, from, to)) return false;
      if (userId && o.userId !== userId) return false;
      if (departmentId && u.departmentId !== departmentId) return false;
      if (shiftId && o.shiftId !== shiftId) return false;
      if (q && !`${u.fullName} ${u.employeeCode}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [requests, from, to, userId, departmentId, shiftId, query]);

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
    setFrom(DEFAULT_FROM);
    setTo(TODAY);
    setQuery("");
    setUserId("");
    setDepartmentId("");
    setShiftId("");
    setPage(1);
  };
  const filtersActive = query || userId || departmentId || shiftId || from !== DEFAULT_FROM || to !== TODAY;

  const openDecision = (mode: DecisionMode, ids: string[]) => setDecision({ mode, ids, key: Date.now() });

  const confirmDecision = (remark: string) => {
    if (!decision) return;
    const ids = new Set(decision.ids);
    const status: RequestStatus = decision.mode === "approve" ? "APPROVED" : "REJECTED";
    const decidedAt = new Date().toISOString();
    setRequests((list) =>
      list.map((o) =>
        ids.has(o.id) && o.status === "PENDING"
          ? { ...o, status, approverId: getCurrentAdmin().id, approverRemark: remark || null, decidedAt }
          : o,
      ),
    );
    setSelected((s) => new Set([...s].filter((id) => !ids.has(id))));
    const n = decision.ids.length;
    setNotice(`${n} overtime request${n > 1 ? "s" : ""} ${status === "APPROVED" ? "approved" : "rejected"}.`);
    setDecision(null);
  };

  const exportRows = (list: OvertimeRequest[]) =>
    downloadCsv(
      `overtime_requests_${from}_${to}.csv`,
      ["Date", "Employee code", "Employee", "Department", "Shift", "Worked (min)", "OT (min)", "Status", "Approver", "Remark", "Decided at"],
      list.map((o) => {
        const u = userById(o.userId)!;
        return [
          o.date,
          u.employeeCode,
          u.fullName,
          departments.find((d) => d.id === u.departmentId)?.name,
          shiftById(o.shiftId)?.name,
          o.workedMinutes,
          o.overtimeMinutes,
          o.status,
          personName(o.approverId),
          o.approverRemark,
          o.decidedAt,
        ];
      }),
    );

  const decisionRequests = decision ? requests.filter((o) => decision.ids.includes(o.id) && o.status === "PENDING") : [];

  return (
    <>
      <PageHeader
        title="Overtime requests"
        subtitle={`Time worked beyond the shift's full day, over the ${OVERTIME_MIN_THRESHOLD} min threshold. Approve to count it as overtime.`}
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

      {notice && (
        <div role="status" className="mt-6 flex items-center gap-2 rounded-[var(--radius-control)] border border-success/30 bg-success-soft px-4 py-2.5 text-[13.5px] text-[#0f7a58]">
          <Check size={16} />
          {notice}
          <button type="button" aria-label="Dismiss" onClick={() => setNotice(null)} className="ml-auto rounded p-0.5 hover:bg-white/60">
            <X size={15} />
          </button>
        </div>
      )}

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
          <DateRangeInput from={from} to={to} max={TODAY} onChange={(f, t) => { setFrom(f); setTo(t); setPage(1); }} />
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
              {(userId || departmentId || shiftId) && (
                <span className={cn("rounded-full px-1.5 text-[11px]", showFilters ? "bg-white/20" : "bg-primary-soft text-primary")}>
                  {[userId, departmentId, shiftId].filter(Boolean).length}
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
            <Select value={shiftId} onChange={(e) => { setShiftId(e.target.value); setPage(1); }} className="w-40" aria-label="Shift">
              <option value="">All shifts</option>
              {shifts.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </Select>
            {filtersActive && (
              <Button variant="ghost" size="sm" onClick={reset}>
                <RotateCcw size={14} /> Reset
              </Button>
            )}
            <div className="ml-auto flex items-center gap-2 text-[13px] text-muted">
              {rows.length} requests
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
                const u = userById(o.userId)!;
                const shift = shiftById(o.shiftId);
                const pending = o.status === "PENDING";
                const on = selected.has(o.id);
                const approver = personName(o.approverId);
                return (
                  <Tr key={o.id} className={on ? "bg-primary-soft/50 hover:bg-primary-soft/60" : ""}>
                    <Td className="pr-0">
                      <input
                        type="checkbox"
                        aria-label={`Select overtime of ${u.fullName} on ${o.date}`}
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
                    <Td className="font-mono text-[12.5px] text-muted">{u.employeeCode}</Td>
                    <Td>
                      <PersonCell name={u.fullName} size={30} href={`/users/${u.id}`} />
                    </Td>
                    <Td>
                      <span className="font-medium">{shift?.name ?? "–"}</span>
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

      <OvertimeDecisionModal
        key={decision?.key ?? 0}
        mode={decision?.mode ?? null}
        requests={decisionRequests}
        onClose={() => setDecision(null)}
        onConfirm={confirmDecision}
      />
      <OvertimeDetailModal request={detail} onClose={() => setDetail(null)} />
    </>
  );
}
