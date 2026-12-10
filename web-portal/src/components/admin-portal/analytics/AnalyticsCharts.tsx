"use client";

import { useMemo, useState, type ReactElement, type ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowDown, ArrowUp, BarChart3 } from "lucide-react";

import { Card, CardHeader, EmptyState, Table, Td, Th, Tr } from "@/components/shared/ui";
import { humanize } from "@/lib/format";
import type { AnalyticsDepartment, AnalyticsMonth } from "@/lib/types";
import { cn } from "@/lib/cn";

const BLUE = "#2864c5";
const AMBER = "#e9a23b";
const RED = "#d94b55";
const GRID = "#e4e8f0";
const TICK = { fontSize: 12, fill: "#5f6b7e" };
const TOOLTIP = { borderRadius: 8, border: "1px solid #e4e8f0", fontSize: 13 };

const monthFmt = new Intl.DateTimeFormat("en-IN", { month: "short", year: "2-digit", timeZone: "UTC" });
/** "2026-03" as "Mar 26". */
export const monthLabel = (month: string) => monthFmt.format(new Date(`${month}-01T00:00:00Z`));
const fmtPct = (v: unknown) => (v === null || v === undefined ? "–" : `${Number(v).toFixed(1)}%`);

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5 text-[12.5px] text-muted">
      <span className="h-2 w-2 rounded-full" style={{ background: color }} />
      {label}
    </span>
  );
}

function ChartCard({ title, subtitle, icon, legend, empty, height = 260, children }: { title: string; subtitle?: string; icon?: ReactNode; legend?: ReactNode; empty: boolean; height?: number; children: ReactElement }) {
  return (
    <Card>
      <CardHeader icon={icon ?? <BarChart3 size={18} />} title={title} subtitle={subtitle} actions={legend} />
      {empty ? (
        <EmptyState title="No data" text="Nothing matches this range and these filters." />
      ) : (
        <div className="px-3 py-4" style={{ height }}>
          <ResponsiveContainer width="100%" height="100%">
            {children}
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}

/** A percentage by month, as a line. */
export function MonthPctChart({ title, subtitle, months, field, color, icon }: { title: string; subtitle: string; months: AnalyticsMonth[]; field: "attendancePct" | "latePct"; color: string; icon?: ReactNode }) {
  const data = months.map((m) => ({ label: monthLabel(m.month), value: m[field] }));
  const values = data.map((d) => d.value).filter((v): v is number => v !== null);
  const empty = values.length === 0;
  const lo = Math.max(0, Math.floor((Math.min(...values) - 3) / 5) * 5);
  const hi = Math.min(100, Math.ceil((Math.max(...values) + 3) / 5) * 5);
  return (
    <ChartCard title={title} subtitle={subtitle} icon={icon} empty={empty}>
      <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={TICK} />
        <YAxis tickLine={false} axisLine={false} tick={TICK} width={44} domain={[lo, hi]} tickFormatter={(v) => `${v}%`} />
        <Tooltip contentStyle={TOOLTIP} formatter={(v) => [fmtPct(v), title.replace(/ by month$/, "")]} />
        <Line type="monotone" dataKey="value" stroke={color} strokeWidth={2.5} dot={{ r: 3, fill: color }} activeDot={{ r: 5 }} />
      </LineChart>
    </ChartCard>
  );
}

export function BlockedByMonthChart({ months }: { months: AnalyticsMonth[] }) {
  const data = months.map((m) => ({ label: monthLabel(m.month), value: m.blockedAttempts }));
  return (
    <ChartCard title="Blocked attempts by month" subtitle="Punches the app refused" empty={!months.length}>
      <BarChart data={data} barCategoryGap="28%">
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={TICK} />
        <YAxis tickLine={false} axisLine={false} tick={TICK} width={40} allowDecimals={false} />
        <Tooltip cursor={{ fill: "#f5f7fb" }} contentStyle={TOOLTIP} formatter={(v) => [v, "Blocked attempts"]} />
        <Bar dataKey="value" fill={RED} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ChartCard>
  );
}

export function BlockedByReasonChart({ reasons }: { reasons: { reason: string; count: number }[] }) {
  const data = reasons.map((r) => ({ label: humanize(r.reason), value: r.count }));
  return (
    <ChartCard title="Blocked attempts by reason" subtitle="Across the whole range" empty={!reasons.length} height={Math.max(220, data.length * 34 + 40)}>
      <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16 }} barCategoryGap="22%">
        <CartesianGrid horizontal={false} stroke={GRID} />
        <XAxis type="number" tickLine={false} axisLine={false} tick={TICK} allowDecimals={false} />
        <YAxis type="category" dataKey="label" tickLine={false} axisLine={false} tick={TICK} width={150} />
        <Tooltip cursor={{ fill: "#f5f7fb" }} contentStyle={TOOLTIP} formatter={(v) => [v, "Attempts"]} />
        <Bar dataKey="value" fill={AMBER} radius={[0, 4, 4, 0]} />
      </BarChart>
    </ChartCard>
  );
}

type SortKey = "departmentName" | "employees" | "attendancePct" | "latePct" | "lateCount";

/** Department comparison: grouped bars plus a sortable table. */
export function DepartmentComparison({ departments }: { departments: AnalyticsDepartment[] }) {
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: "attendancePct", desc: true });
  const rows = useMemo(() => {
    const list = departments.slice();
    list.sort((a, b) => {
      const x = a[sort.key];
      const y = b[sort.key];
      // Percentages can be null (nothing to count): they sort below every number.
      const c = typeof x === "string" ? x.localeCompare(String(y)) : (x ?? -1) - Number(y ?? -1);
      return sort.desc ? -c : c;
    });
    return list;
  }, [departments, sort]);
  const data = departments.map((d) => ({ label: d.departmentName, attendance: d.attendancePct, late: d.latePct }));

  const head = (key: SortKey, label: string, right = false) => (
    <Th className={right ? "text-right" : undefined}>
      <button
        type="button"
        onClick={() => setSort((s) => ({ key, desc: s.key === key ? !s.desc : key !== "departmentName" }))}
        className={cn("inline-flex items-center gap-1 uppercase hover:text-ink", sort.key === key && "text-ink")}
      >
        {label}
        {sort.key === key && (sort.desc ? <ArrowDown size={13} /> : <ArrowUp size={13} />)}
      </button>
    </Th>
  );

  return (
    <Card>
      <CardHeader
        icon={<BarChart3 size={18} />}
        title="Department comparison"
        subtitle="Attendance % and late % per department, for the whole range"
        actions={
          <div className="flex items-center gap-4">
            <Legend color={BLUE} label="Attendance %" />
            <Legend color={AMBER} label="Late %" />
          </div>
        }
      />
      {!departments.length ? (
        <EmptyState title="No departments" text="Nothing matches this range and these filters." />
      ) : (
        <>
          <div className="h-[280px] px-3 py-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} barGap={3} barCategoryGap="26%">
                <CartesianGrid vertical={false} stroke={GRID} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={TICK} interval={0} />
                <YAxis tickLine={false} axisLine={false} tick={TICK} width={44} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                <Tooltip cursor={{ fill: "#f5f7fb" }} contentStyle={TOOLTIP} formatter={(v, name) => [fmtPct(v), name]} />
                <Bar dataKey="attendance" name="Attendance %" fill={BLUE} radius={[4, 4, 0, 0]} />
                <Bar dataKey="late" name="Late %" fill={AMBER} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="border-t border-line">
            <Table>
              <thead>
                <tr>
                  {head("departmentName", "Department")}
                  {head("employees", "Employees", true)}
                  {head("attendancePct", "Attendance %", true)}
                  {head("latePct", "Late %", true)}
                  {head("lateCount", "Late count", true)}
                </tr>
              </thead>
              <tbody>
                {rows.map((d) => (
                  <Tr key={d.departmentId ?? "none"}>
                    <Td className="font-medium text-ink">{d.departmentName}</Td>
                    <Td className="text-right tabular-nums">{d.employees}</Td>
                    <Td className="text-right tabular-nums">{fmtPct(d.attendancePct)}</Td>
                    <Td className="text-right tabular-nums">{fmtPct(d.latePct)}</Td>
                    <Td className="text-right tabular-nums">{d.lateCount.toLocaleString("en-IN")}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </div>
        </>
      )}
    </Card>
  );
}

export const CHART_COLORS = { BLUE, AMBER, RED };
