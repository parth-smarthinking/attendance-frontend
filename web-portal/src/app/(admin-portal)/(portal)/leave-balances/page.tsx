"use client";

import { useMemo, useState } from "react";
import { BatteryLow, CalendarCheck2, CalendarPlus, CalendarMinus2, CircleHelp, Download, Eye, Layers, RotateCcw, SlidersHorizontal, Users, WalletCards } from "lucide-react";

import { FilterChip, PageSizeSelect, SortTh, useSort } from "@/components/admin-portal/attendance/controls";
import { downloadCsv } from "@/components/admin-portal/attendance/utils";
import { LeaveAdjustModal, type AdjustInput } from "@/components/admin-portal/leaves/LeaveAdjustModal";
import { BalanceMeter, balanceTone, HowBalancesWork } from "@/components/admin-portal/leaves/LeaveBalanceParts";
import { LeaveSummaryModal } from "@/components/admin-portal/leaves/LeaveSummaryModal";
import { fmtDays, fmtLeaveNum, fmtSigned, isLowBalance, LEDGER, LEDGER_KEYS, LOW_BALANCE } from "@/components/admin-portal/leaves/leave-utils";
import { errorNotice, LoadState, PageNotice, type Notice } from "@/components/admin-portal/PageNotice";
import { PageHeader } from "@/components/shared/layout/PageHeader";
import { Avatar, Button, Card, EmptyState, KpiCard, LinkButton, Pagination, SearchInput, Segmented, Select, Table, Td, Th, Tr } from "@/components/shared/ui";
import { adjustLeaveBalance, currentLeaveYear, listLeaveBalances, type LeaveBalanceRow } from "@/lib/admin-portal/leave-balances";
import { loadLeaveFilters } from "@/lib/admin-portal/leave-requests";
import { useCurrentAdmin } from "@/lib/admin-portal/session";
import { cn } from "@/lib/cn";
import { createStore } from "@/lib/local-store";
import { useAsync } from "@/lib/use-async";
import { useDeptScope } from "@/lib/admin-portal/dept-scope";

type SortKey = "code" | "name" | "balance";
type View = "simple" | "detailed";

/** Remembers that HR closed the "How leave balances work" box. */
const helpStore = createStore("wt.leave-balances.help", { hidden: false });

async function loadBalances(year: number) {
  const [balances, filters] = await Promise.all([listLeaveBalances(year), loadLeaveFilters()]);
  return { ...balances, departments: filters.departments };
}

/** Leave balances: days left per employee; HR can change a balance (half-day steps) with a reason. */
export default function LeaveBalancesPage() {
  const admin = useCurrentAdmin();
  const canAdjust = admin.role === "SUPER_ADMIN" || admin.role === "ADMIN";
  const help = helpStore.use();
  const thisYear = currentLeaveYear();
  const years = [thisYear, thisYear - 1];
  const [year, setYear] = useState(thisYear);
  const { data, error, loading, reload } = useAsync(() => loadBalances(year), [year]);
  const [typeId, setTypeId] = useState("");
  const leaveType = data?.leaveTypes.find((t) => t.id === typeId) ?? data?.defaultLeaveType ?? null;
  const list = useMemo(() => (data?.rows ?? []).filter((r) => r.leaveTypeId === leaveType?.id), [data, leaveType]);
  const perYear = leaveType?.yearlyQuota ?? 0;
  const [view, setView] = useState<View>("simple");
  const [query, setQuery] = useState("");
  const [deptId, setDeptId] = useDeptScope(); // shared with the top-bar department filter
  const [lowOnly, setLowOnly] = useState(false);
  const { sort, onSort } = useSort<SortKey>("name", "asc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [summaryOf, setSummaryOf] = useState<string | null>(null);
  const [adjustOf, setAdjustOf] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  /** Wrap a setter so changing a filter goes back to page 1. */
  const p1 =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setPage(1);
    };

  const scoped = list.filter((r) => {
    const q = query.trim().toLowerCase();
    return (!deptId || r.department?.id === deptId) && (!q || `${r.user.fullName} ${r.user.employeeCode}`.toLowerCase().includes(q));
  });
  const lowCount = scoped.filter(isLowBalance).length;
  const rows = scoped
    .filter((r) => !lowOnly || isLowBalance(r))
    .sort((a, b) => {
      const v =
        sort.key === "balance"
          ? a.balance - b.balance
          : sort.key === "name"
            ? a.user.fullName.localeCompare(b.user.fullName)
            : a.user.employeeCode.localeCompare(b.user.employeeCode);
      return sort.dir === "asc" ? v : -v;
    });
  const pageRows = rows.slice((page - 1) * pageSize, page * pageSize);
  const filtersActive = !!(query || deptId || lowOnly);
  const sum = (pick: (r: LeaveBalanceRow) => number) => scoped.reduce((t, r) => t + pick(r), 0);
  // Popups follow reloads (after a change), so look the row up by id.
  const summaryRow = summaryOf ? (list.find((r) => r.user.id === summaryOf) ?? null) : null;
  const adjustRow = adjustOf ? (list.find((r) => r.user.id === adjustOf) ?? null) : null;

  const reset = () => {
    setQuery("");
    setDeptId("");
    setLowOnly(false);
    setPage(1);
  };

  /** POST /leave-balances/adjust */
  const confirm = async (input: AdjustInput) => {
    if (!adjustRow) return;
    setBusy(true);
    try {
      const updated = await adjustLeaveBalance({ userId: adjustRow.user.id, leaveTypeId: adjustRow.leaveTypeId, year: adjustRow.year, ...input });
      setNotice({
        tone: "success",
        text: `Done. ${input.days > 0 ? "Gave" : "Took away"} ${fmtDays(Math.abs(input.days))} of leave ${input.days > 0 ? "to" : "from"} ${adjustRow.user.fullName}. They now have ${fmtDays(updated.balance)} left.`,
      });
      reload();
    } catch (e) {
      setNotice(errorNotice(e, "Couldn't change the leave balance."));
    } finally {
      setAdjustOf(null);
      setBusy(false);
    }
  };

  // Export keeps the payroll names (Opening, Credited…) so the file matches other systems.
  const exportCsv = () =>
    downloadCsv(
      `leave_balances_${year}${leaveType ? `_${leaveType.code}` : ""}.csv`,
      ["Emp code", "Name", "Department", ...LEDGER_KEYS.map((k) => LEDGER[k].term), "Remark"],
      rows.map((r) => [r.user.employeeCode, r.user.fullName, r.department?.name, ...LEDGER_KEYS.map((k) => r[k]), creditRemark(r)]),
    );

  const nameCell = (r: LeaveBalanceRow) => (
    <button type="button" onClick={() => setSummaryOf(r.user.id)} className="group/name flex items-center gap-3 text-left" title="See this employee's leave">
      <Avatar name={r.user.fullName} size={30} />
      <span className="min-w-0">
        <span className="block truncate font-medium text-ink group-hover/name:text-primary">{r.user.fullName}</span>
        {r.department && <span className="block truncate text-[12px] text-muted">{r.department.name}</span>}
      </span>
    </button>
  );

  const actions = (r: LeaveBalanceRow) => (
    <span className="inline-flex items-center gap-1.5">
      <Button variant="secondary" size="sm" onClick={() => setSummaryOf(r.user.id)} aria-label={`View leave of ${r.user.fullName}`}>
        <Eye size={14} /> View
      </Button>
      {canAdjust && (
        <Button variant="secondary" size="sm" onClick={() => setAdjustOf(r.user.id)} aria-label={`Change leave balance of ${r.user.fullName}`}>
          <SlidersHorizontal size={14} /> Change balance
        </Button>
      )}
    </span>
  );

  return (
    <>
      <PageHeader
        title="Leave balances"
        subtitle={
          leaveType
            ? `How many days of ${leaveType.name} every employee has left this year. Everyone gets ${fmtLeaveNum(perYear)} a year.`
            : "How many leave days every employee has left this year."
        }
        breadcrumbs={[{ label: "Leave balances" }]}
        actions={
          <>
            {help.hidden && (
              <Button variant="ghost" onClick={() => helpStore.set({ hidden: false })}>
                <CircleHelp size={16} /> How it works
              </Button>
            )}
            {data && data.leaveTypes.length > 1 && (
              <Select value={leaveType?.id ?? ""} onChange={(e) => { setTypeId(e.target.value); setPage(1); }} className="w-48" aria-label="Leave type">
                {data.leaveTypes.map((t) => (
                  <option key={t.id} value={t.id}>{t.name} ({t.code})</option>
                ))}
              </Select>
            )}
            <Select value={year} onChange={(e) => { setYear(Number(e.target.value)); setPage(1); }} className="w-32" aria-label="Year">
              {years.map((y) => (
                <option key={y} value={y}>Year {y}</option>
              ))}
            </Select>
            <Button variant="secondary" onClick={exportCsv} disabled={!rows.length}>
              <Download size={16} /> Export
            </Button>
          </>
        }
      />

      {!help.hidden && leaveType && <HowBalancesWork perYear={perYear} onHide={() => helpStore.set({ hidden: true })} />}

      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <KpiCard label="Employees" value={scoped.length} sub={`Tracked in ${year}`} icon={<Users size={18} />} tone="blue" />
        <KpiCard label="Days left" value={fmtLeaveNum(sum((r) => r.balance))} sub="All employees together" icon={<CalendarCheck2 size={18} />} tone="green" />
        <KpiCard label="Days taken" value={fmtLeaveNum(sum((r) => r.used))} sub={`Approved leave in ${year}`} icon={<CalendarMinus2 size={18} />} tone="navy" />
        <KpiCard
          label="Running low"
          value={lowCount}
          sub={`${LOW_BALANCE} day or less left · click to see them`}
          icon={<BatteryLow size={18} />}
          tone="amber"
          active={lowOnly}
          onClick={() => p1(setLowOnly)(!lowOnly)}
        />
      </div>

      <Card>
        <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3">
          <SearchInput value={query} onChange={p1(setQuery)} placeholder="Find an employee by name or code" className="w-72" />
          <Select value={deptId} onChange={(e) => p1(setDeptId)(e.target.value)} className="w-48" aria-label="Department">
            <option value="">All departments</option>
            {data?.departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </Select>
          <FilterChip active={lowOnly} onClick={() => p1(setLowOnly)(!lowOnly)}>
            Running low only
          </FilterChip>
          {filtersActive && (
            <Button variant="ghost" size="sm" onClick={reset}>
              <RotateCcw size={14} /> Reset
            </Button>
          )}
          <div className="ml-auto">
            <Segmented
              value={view}
              onChange={setView}
              options={[
                { value: "simple", label: "Simple" },
                { value: "detailed", label: "Detailed" },
              ]}
            />
          </div>
        </div>

        <PageNotice notice={notice} onDismiss={() => setNotice(null)} className="mb-0 rounded-none border-x-0 border-t-0" />

        {!data && (
          <div className="p-4">
            <LoadState loading={loading} error={error} onRetry={reload} label="leave balances" />
          </div>
        )}

        {data && (
          <Table>
            <thead>
              <tr>
                <SortTh label="Emp code" sortKey="code" sort={sort} onSort={onSort} />
                <SortTh label="Name" sortKey="name" sort={sort} onSort={onSort} />
                {view === "simple" ? (
                  <SortTh label="Leaves" sortKey="balance" sort={sort} onSort={onSort} />
                ) : (
                  LEDGER_KEYS.map((k) =>
                    k === "balance" ? (
                      <SortTh key={k} label={<HeaderHelp k={k} />} sortKey="balance" sort={sort} onSort={onSort} className="text-right" />
                    ) : (
                      <Th key={k} className="text-right normal-case tracking-normal">
                        <HeaderHelp k={k} />
                      </Th>
                    ),
                  )
                )}
                <Th>Remark</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((r) => (
                <Tr key={r.user.id}>
                  <Td className="font-mono text-[12.5px] text-muted">{r.user.employeeCode}</Td>
                  <Td>{nameCell(r)}</Td>
                  {view === "simple" ? (
                    <Td>
                      <BalanceMeter b={r} />
                    </Td>
                  ) : (
                    <>
                      <Td className="text-right tabular-nums text-muted">{fmtLeaveNum(r.opening)}</Td>
                      <Td className="text-right tabular-nums text-muted">{fmtLeaveNum(r.credited)}</Td>
                      <Td className="text-right tabular-nums text-muted">{fmtLeaveNum(r.used)}</Td>
                      <Td className={cn("text-right tabular-nums", r.adjusted > 0 ? "font-medium text-success" : r.adjusted < 0 ? "font-medium text-danger" : "text-subtle")}>
                        {r.adjusted === 0 ? "–" : fmtSigned(r.adjusted)}
                      </Td>
                      <Td className="text-right">
                        <span className={cn("inline-block min-w-9 rounded-[6px] px-1.5 py-0.5 text-center font-semibold tabular-nums", balanceTone(r).soft)}>
                          {fmtLeaveNum(r.balance)}
                        </span>
                      </Td>
                    </>
                  )}
                  <Td>
                    <CreditRemark r={r} />
                  </Td>
                  <Td className="text-right">{actions(r)}</Td>
                </Tr>
              ))}
              {!pageRows.length && (
                <tr>
                  <Td colSpan={view === "simple" ? 5 : 4 + LEDGER_KEYS.length}>
                    {!leaveType ? (
                      <>
                        <EmptyState icon={<Layers size={28} />} title="No leave balances yet" text={`Balances appear once a leave type is set up. Add one on the Leave types page.`} />
                        {canAdjust && (
                          <div className="flex justify-center pb-8">
                            <LinkButton href="/leave-types" variant="secondary">Open leave types</LinkButton>
                          </div>
                        )}
                      </>
                    ) : (
                      <EmptyState
                        icon={<WalletCards size={28} />}
                        title={lowOnly ? "Nobody is running low" : list.length ? "No employees found" : "No employees yet"}
                        text={lowOnly ? "Everyone has more than 1 day of leave left." : list.length ? "Check the spelling, or clear the search and filters." : "Balances are shown for active employees whose attendance is tracked."}
                      />
                    )}
                  </Td>
                </tr>
              )}
            </tbody>
          </Table>
        )}

        {data && (
          <div className="flex flex-wrap items-center justify-between border-t border-line">
            <Legend />
            <div className="flex items-center gap-2 pl-4 text-[13px] text-muted">
              <PageSizeSelect value={pageSize} onChange={(n) => { setPageSize(n); setPage(1); }} />
              <Pagination page={page} pageSize={pageSize} total={rows.length} onPage={setPage} />
            </div>
          </div>
        )}
      </Card>

      <LeaveSummaryModal row={summaryRow} canAdjust={canAdjust} onClose={() => setSummaryOf(null)} onChange={() => summaryRow && setAdjustOf(summaryRow.user.id)} />
      <LeaveAdjustModal row={adjustRow} onClose={() => setAdjustOf(null)} onConfirm={confirm} busy={busy} />
    </>
  );
}

/** Yearly leave line: "+15 given for 2026" (and what came over from last year). */
function creditText(r: LeaveBalanceRow) {
  if (!r.credited && !r.opening) return "No leave given yet";
  const given = r.credited ? `+${fmtLeaveNum(r.credited)} given for ${r.year}` : "";
  const carried = r.opening ? `+${fmtLeaveNum(r.opening)} carried over` : "";
  return [given, carried].filter(Boolean).join(" · ");
}

/** HR line, only for this employee: "+1.5 given by HR this year". */
function hrText(r: LeaveBalanceRow) {
  if (!r.adjusted) return null;
  return `${fmtSigned(r.adjusted)} ${r.adjusted > 0 ? "given" : "taken away"} by HR in ${r.year}`;
}

const creditRemark = (r: LeaveBalanceRow) => [creditText(r), hrText(r)].filter(Boolean).join(" · ");

function CreditRemark({ r }: { r: LeaveBalanceRow }) {
  const hr = hrText(r);
  const given = r.credited > 0 || r.opening > 0;
  return (
    <span className="block text-[13px]">
      <span className={cn("flex items-center gap-1.5", given ? "text-[#0f7a58]" : "text-subtle")} title="Yearly leave, given at the start of the year">
        {given && <CalendarPlus size={14} className="shrink-0" />}
        {creditText(r)}
      </span>
      {hr && (
        <span className={cn("mt-0.5 flex items-center gap-1.5 font-medium", r.adjusted > 0 ? "text-primary" : "text-danger")} title="Changes made by HR for this employee">
          <SlidersHorizontal size={13} className="shrink-0" />
          {hr}
        </span>
      )}
    </span>
  );
}

/** Detailed-view header: plain name, with the explanation and payroll term on hover. */
function HeaderHelp({ k }: { k: (typeof LEDGER_KEYS)[number] }) {
  return (
    <span title={`${LEDGER[k].help} (${LEDGER[k].term})`} className="cursor-help border-b border-dotted border-subtle normal-case tracking-normal">
      {LEDGER[k].label}
    </span>
  );
}

/** What the colours mean, under the table. */
function Legend() {
  const item = (cls: string, text: string) => (
    <span className="flex items-center gap-1.5">
      <span className={cn("h-2.5 w-2.5 rounded-full", cls)} />
      {text}
    </span>
  );
  return (
    <div className="flex flex-wrap items-center gap-4 px-5 py-3 text-[12.5px] text-muted">
      {item("bg-primary", "Enough days left")}
      {item("bg-warning", "Running low (1 day or less)")}
      {item("bg-danger", "Nothing left")}
    </div>
  );
}
