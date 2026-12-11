"use client";

import { useState } from "react";
import { CalendarClock, CircleAlert, Clock3, Percent, RotateCcw, ShieldAlert, TrendingUp, Users, UsersRound } from "lucide-react";

import { PageHeader } from "@/components/shared/layout/PageHeader";
import { Button, Card, FilterBar, Input, KpiCard, Select } from "@/components/shared/ui";
import { LoadState } from "@/components/admin-portal/PageNotice";
import { BlockedByMonthChart, BlockedByReasonChart, CHART_COLORS, DepartmentComparison, MonthPctChart, monthLabel } from "@/components/admin-portal/analytics/AnalyticsCharts";
import { addMonths, getAnalyticsOverview, rangeError } from "@/lib/admin-portal/analytics";
import { useRefData } from "@/lib/admin-portal/ref-data";
import { useCurrentAdmin } from "@/lib/admin-portal/session";
import { useToday } from "@/lib/today";
import { useAsync } from "@/lib/use-async";
import { useDeptScope } from "@/lib/admin-portal/dept-scope";

const fmtPctOrDash = (v: number | null) => (v === null ? "–" : `${v.toFixed(1)}%`);

/** W22 — Analytics (BRD 10.4): 12-month trends and department comparison. Managers see their own team. */
export default function AnalyticsPage() {
  const admin = useCurrentAdmin();
  const isManager = admin.role === "MANAGER";
  const ref = useRefData();

  const today = useToday();
  const defaultTo = today.slice(0, 7);
  const defaultFrom = defaultTo ? addMonths(defaultTo, -11) : "";
  const [fromState, setFrom] = useState<string | null>(null);
  const [toState, setTo] = useState<string | null>(null);
  const [departmentId, setDepartmentId] = useDeptScope(); // shared with the top-bar department filter
  const [siteId, setSiteId] = useState("");
  const from = fromState ?? defaultFrom;
  const to = toState ?? defaultTo;
  const problem = today ? rangeError(from, to) : null;

  const { data, error, loading, reload } = useAsync(
    () =>
      !today || problem
        ? Promise.resolve(null)
        : getAnalyticsOverview({ from, to, department_id: isManager ? undefined : departmentId || undefined, site_id: siteId || undefined }),
    [today, from, to, departmentId, siteId, isManager, problem],
  );

  const reset = () => {
    setFrom(null);
    setTo(null);
    setDepartmentId("");
    setSiteId("");
  };
  const filtered = fromState !== null || toState !== null || !!departmentId || !!siteId;
  const t = data?.totals;

  return (
    <>
      <PageHeader
        title="Analytics"
        subtitle="Attendance, late and blocked-attempt trends over up to 12 months, and how departments compare"
        breadcrumbs={[{ label: "Insights" }, { label: "Analytics" }]}
      />

      {isManager && (
        <div className="mb-5 flex items-start gap-3 rounded-[var(--radius-card)] border border-primary/25 bg-primary-soft px-4 py-3 text-[13.5px] text-navy">
          <UsersRound size={18} className="mt-0.5 shrink-0" />
          <span>
            Showing <span className="font-semibold">your team only</span>. Admins see the whole company.
          </span>
        </div>
      )}

      <Card className="mb-6">
        <FilterBar className="p-4">
          <label className="flex items-center gap-2 text-[13px] text-muted">
            From
            <Input type="month" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className="w-40" aria-label="From month" />
          </label>
          <label className="flex items-center gap-2 text-[13px] text-muted">
            To
            <Input type="month" value={to} min={from || undefined} max={defaultTo || undefined} onChange={(e) => setTo(e.target.value)} className="w-40" aria-label="To month" />
          </label>
          {!isManager && (
            <Select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} className="w-48" aria-label="Department">
              <option value="">All departments</option>
              {ref.departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
          )}
          <Select value={siteId} onChange={(e) => setSiteId(e.target.value)} className="w-48" aria-label="Site">
            <option value="">All sites</option>
            {ref.sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
          {filtered && (
            <Button variant="ghost" onClick={reset}>
              <RotateCcw size={15} /> Reset
            </Button>
          )}
          {data && !problem && (
            <span className="ml-auto flex items-center gap-1.5 text-[13px] text-muted">
              <CalendarClock size={14} className="text-subtle" />
              {monthLabel(data.from.slice(0, 7))} – {monthLabel(data.to.slice(0, 7))} · {data.months.length} {data.months.length === 1 ? "month" : "months"}
            </span>
          )}
        </FilterBar>
        {problem && (
          <div role="alert" className="mx-4 mb-4 flex items-center gap-2 rounded-[var(--radius-control)] border border-danger/30 bg-danger-soft px-3 py-2.5 text-[13px] text-[#b3343e]">
            <CircleAlert size={16} className="shrink-0" />
            {problem}
          </div>
        )}
      </Card>

      {!problem && !data && <LoadState loading={loading || !today} error={error} onRetry={reload} label="analytics" />}

      {!problem && data && t && (
        <div className={loading ? "opacity-60 transition-opacity" : undefined}>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
            <KpiCard label="Attendance %" value={fmtPctOrDash(t.attendancePct)} sub="Days present out of working days" icon={<Percent size={17} />} tone="green" />
            <KpiCard label="Late %" value={fmtPctOrDash(t.latePct)} sub="Late check-ins out of days present" icon={<TrendingUp size={17} />} tone="amber" />
            <KpiCard label="Late count" value={t.lateCount.toLocaleString("en-IN")} sub="Late check-ins in the range" icon={<Clock3 size={17} />} tone="orange" />
            <KpiCard label="Employees" value={t.employees.toLocaleString("en-IN")} sub={isManager ? "In your team" : "Matching the filters"} icon={<Users size={17} />} tone="blue" />
            <KpiCard label="Blocked attempts" value={t.blockedAttempts.toLocaleString("en-IN")} sub="Punches the app refused" icon={<ShieldAlert size={17} />} tone="red" />
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-2">
            <MonthPctChart title="Attendance % by month" subtitle="Days present out of working days" months={data.months} field="attendancePct" color={CHART_COLORS.BLUE} />
            <MonthPctChart title="Late % by month" subtitle="Late check-ins out of days present" months={data.months} field="latePct" color={CHART_COLORS.AMBER} />
            <BlockedByMonthChart months={data.months} />
            <BlockedByReasonChart reasons={data.blockedByReason} />
          </div>

          <div className="mt-6">
            <DepartmentComparison departments={data.departments} />
          </div>
        </div>
      )}
    </>
  );
}
