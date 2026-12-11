"use client";

import { useMemo, useState } from "react";
import { Check, CircleCheck, CircleX, Eye, FilePenLine, Hourglass, RotateCcw, TimerOff, X } from "lucide-react";

import { DateRangeInput, PageSizeSelect, SortTh, useSort } from "@/components/admin-portal/attendance/controls";
import { errorNotice, LoadState, PageNotice, type Notice } from "@/components/admin-portal/PageNotice";
import { RegularizationModal, type RegularizationModalMode } from "@/components/admin-portal/regularizations/RegularizationModal";
import { fmtClock } from "@/components/admin-portal/shifts/shift-utils";
import { PageHeader } from "@/components/shared/layout/PageHeader";
import { Button, Card, EmptyState, KpiCard, Pagination, PersonCell, SearchInput, Select, Table, Tabs, Td, Th, Tr } from "@/components/shared/ui";
import { LeaveStatusBadge, REGULARIZATION_TYPE_META, RegularizationTypeBadge } from "@/components/shared/ui/status";
import {
  decideRegularization,
  listRegularizations,
  loadRegularizationFilters,
  regularizationToday,
  type RegularizationRow,
} from "@/lib/admin-portal/regularizations";
import { useDeptScope } from "@/lib/admin-portal/dept-scope";
import { listUsers } from "@/lib/admin-portal/api";
import { businessToday, fmtDate, fmtDateTime } from "@/lib/format";
import type { RegularizationType, RequestStatus } from "@/lib/types";
import { useAsync } from "@/lib/use-async";

async function loadPage() {
  const [requests, filters, users] = await Promise.all([listRegularizations(), loadRegularizationFilters(), listUsers()]);
  return { requests, ...filters, deptOf: new Map(users.map((u) => [u.id, u.departmentId])) };
}

type Tab = Exclude<RequestStatus, "CANCELLED"> | "ALL";
type SortKey = "requested" | "employee" | "date";

/** Business month (YYYY-MM, IST) of a timestamp. */
const monthOf = (iso: string | null) => (iso ? businessToday(new Date(iso)).slice(0, 7) : "");
const isMissing = (r: RegularizationRow) => r.type !== "WRONG_TIME";

/** Regularizations queue (default tab PENDING): fix a day's check-in / check-out. Approve / reject with a remark. */
export default function RegularizationsPage() {
  const { data, error, loading, reload } = useAsync(loadPage, []);
  const today = regularizationToday();
  const month = today.slice(0, 7);
  const list = useMemo(() => data?.requests ?? [], [data]);
  const [deptId] = useDeptScope(); // top-bar department filter
  const [tab, setTab] = useState<Tab>("PENDING");
  const [query, setQuery] = useState("");
  const [type, setType] = useState<"" | RegularizationType>("");
  const [siteId, setSiteId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const { sort, onSort } = useSort<SortKey>("requested");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [target, setTarget] = useState<{ mode: RegularizationModalMode; request: RegularizationRow } | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  /** Wrap a setter so changing a filter goes back to page 1. */
  const p1 =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setPage(1);
    };

  const filtered = list.filter((r) => {
    const q = query.trim().toLowerCase();
    return (
      (!type || r.type === type) &&
      (!siteId || r.site?.id === siteId) &&
      (!deptId || data?.deptOf.get(r.user.id) === deptId) &&
      (!from || r.date >= from) &&
      (!to || r.date <= to) &&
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
      const v =
        sort.key === "employee" ? a.user.fullName.localeCompare(b.user.fullName) : sort.key === "date" ? a.date.localeCompare(b.date) : a.requestedAt.localeCompare(b.requestedAt);
      return sort.dir === "asc" ? v : -v;
    });
  const pageRows = rows.slice((page - 1) * pageSize, page * pageSize);
  const filtersActive = !!(type || siteId || from || to || query);

  const kpi = {
    pending: list.filter((r) => r.status === "PENDING").length,
    missing: list.filter((r) => r.status === "PENDING" && isMissing(r)).length,
    approved: list.filter((r) => r.status === "APPROVED" && monthOf(r.decidedAt) === month).length,
    rejected: list.filter((r) => r.status === "REJECTED" && monthOf(r.decidedAt) === month).length,
  };

  const reset = () => {
    setQuery("");
    setType("");
    setSiteId("");
    setFrom("");
    setTo("");
    setPage(1);
  };

  const showTab = (t: Tab) => {
    setTab(t);
    setPage(1);
  };

  /** POST /regularizations/:id/approve | reject */
  const confirm = async (remark: string) => {
    if (!target || target.mode === "view") return;
    const { mode, request } = target;
    setBusy(true);
    try {
      await decideRegularization(request.id, mode, remark);
      setNotice({
        tone: "success",
        text: `Regularization of ${request.user.fullName} for ${fmtDate(request.date)} was ${mode === "approve" ? "approved" : "rejected"}.`,
      });
      reload();
    } catch (e) {
      setNotice(errorNotice(e, "Couldn't update the regularization request."));
    } finally {
      setTarget(null);
      setBusy(false);
    }
  };

  const time = (t: string | null) => (t ? <span className="font-medium">{fmtClock(t)}</span> : <span className="text-subtle">–</span>);

  return (
    <>
      <PageHeader
        title="Regularizations"
        subtitle="Requests from employees to fix a day's check-in or check-out. Approving updates that day's attendance."
        breadcrumbs={[{ label: "Regularizations" }]}
      />

      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <KpiCard label="Pending" value={kpi.pending} sub="Waiting for a decision" icon={<Hourglass size={18} />} tone="amber" active={tab === "PENDING"} onClick={() => showTab("PENDING")} />
        <KpiCard label="Missing punches" value={kpi.missing} sub="Pending · no check-in or check-out" icon={<TimerOff size={18} />} tone="purple" />
        <KpiCard label="Approved" value={kpi.approved} sub="Decided this month" icon={<CircleCheck size={18} />} tone="green" active={tab === "APPROVED"} onClick={() => showTab("APPROVED")} />
        <KpiCard label="Rejected" value={kpi.rejected} sub="Decided this month" icon={<CircleX size={18} />} tone="red" active={tab === "REJECTED"} onClick={() => showTab("REJECTED")} />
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
          <DateRangeInput from={from} to={to} max={today} onChange={(f, t) => { setFrom(f); setTo(t); setPage(1); }} />
          <Select value={type} onChange={(e) => p1(setType)(e.target.value as "" | RegularizationType)} className="w-48" aria-label="Type">
            <option value="">All types</option>
            {(Object.keys(REGULARIZATION_TYPE_META) as RegularizationType[]).map((t) => (
              <option key={t} value={t}>{REGULARIZATION_TYPE_META[t].label}</option>
            ))}
          </Select>
          <Select value={siteId} onChange={(e) => p1(setSiteId)(e.target.value)} className="w-48" aria-label="Site">
            <option value="">All sites</option>
            {data?.sites.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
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
            <LoadState loading={loading} error={error} onRetry={reload} label="regularization requests" />
          </div>
        )}

        {data && (
          <>
            <Table>
              <thead>
                <tr>
                  <SortTh label="Requested on" sortKey="requested" sort={sort} onSort={onSort} />
                  <Th>Emp code</Th>
                  <SortTh label="Name" sortKey="employee" sort={sort} onSort={onSort} />
                  <SortTh label="Date" sortKey="date" sort={sort} onSort={onSort} />
                  <Th>Type</Th>
                  <Th>Requested in</Th>
                  <Th>Requested out</Th>
                  <Th>Site</Th>
                  <Th>Reason</Th>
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
                      <Td className="text-muted">{fmtDateTime(r.requestedAt)}</Td>
                      <Td className="font-mono text-[12.5px] text-muted">{r.user.employeeCode}</Td>
                      <Td>
                        <PersonCell name={r.user.fullName} href={`/users/${r.user.id}`} size={30} />
                      </Td>
                      <Td>{fmtDate(r.date)}</Td>
                      <Td>
                        <RegularizationTypeBadge type={r.type} />
                      </Td>
                      <Td>{time(r.requestedIn)}</Td>
                      <Td>{time(r.requestedOut)}</Td>
                      <Td className="text-muted">{r.site?.name ?? "–"}</Td>
                      <Td>
                        <span className="block max-w-[220px] truncate text-muted" title={r.reason}>
                          {r.reason}
                        </span>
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
                          <Button variant="secondary" size="sm" onClick={() => setTarget({ mode: "view", request: r })} aria-label={`View regularization of ${r.user.fullName}`}>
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
                    <Td colSpan={12}>
                      <EmptyState
                        icon={<FilePenLine size={28} />}
                        title={tab === "PENDING" && !filtersActive ? "No pending regularizations" : "No regularization requests match"}
                        text={tab === "PENDING" && !filtersActive ? "Requests from employees to fix a punch appear here." : "Try another tab, filter or search."}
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

      <RegularizationModal
        target={target}
        onClose={() => setTarget(null)}
        onMode={(mode) => setTarget((t) => (t ? { mode, request: t.request } : t))}
        onConfirm={confirm}
        busy={busy}
      />
    </>
  );
}
