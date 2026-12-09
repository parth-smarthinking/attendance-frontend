"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  AlarmClock,
  CalendarDays,
  CircleCheck,
  CircleX,
  Download,
  LogIn,
  LogOut,
  RefreshCw,
  ShieldAlert,
  UserRoundX,
  Users,
} from "lucide-react";

import { PageHeader } from "@/components/shared/layout/PageHeader";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  KpiCard,
  LinkButton,
  Pagination,
  PersonCell,
  Select,
  SearchInput,
  Table,
  Tabs,
  Td,
  Th,
  Tr,
} from "@/components/shared/ui";
import { SelfieThumb } from "@/components/shared/ui/SelfieThumb";
import { StatusBadge } from "@/components/shared/ui/status";
import { fmtMinutes, fmtTime, fmtWeekday } from "@/lib/format";
import {
  attendanceDays,
  blockedAttempts,
  departments,
  deptById,
  punchById,
  shiftById,
  siteById,
  sites,
  TODAY,
  todayDays,
  userById,
} from "@/lib/mock-data";
import type { AttendanceDay } from "@/lib/types";

type Kpi = "all" | "checkedIn" | "late" | "notYetIn" | "checkedOut" | "absent" | "off";

const KPI_FILTER: Record<Kpi, (d: AttendanceDay) => boolean> = {
  all: () => true,
  checkedIn: (d) => !!d.checkInAt && !d.checkOutAt,
  late: (d) => d.lateMinutes > (shiftById(d.shiftId)?.graceMin ?? 10) && !!d.checkInAt,
  notYetIn: (d) => !d.checkInAt && d.status !== "WEEK_OFF" && d.status !== "HOLIDAY",
  checkedOut: (d) => !!d.checkOutAt,
  absent: (d) => d.status === "ABSENT",
  off: (d) => d.status === "WEEK_OFF" || d.status === "HOLIDAY",
};

const PAGE_SIZE = 10;

/** W2 — Today dashboard: KPI cards, trend, live activity, department split, today list (auto-refresh 60 s). */
export default function DashboardPage() {
  const [kpi, setKpi] = useState<Kpi>("all");
  const [siteId, setSiteId] = useState("");
  const [deptId, setDeptId] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [feedTab, setFeedTab] = useState<"in" | "ontime" | "late">("in");
  const [refreshedAgo, setRefreshedAgo] = useState(0);

  // ADM-02: auto-refresh every 60 s (demo: just resets the counter)
  useEffect(() => {
    const t = setInterval(() => setRefreshedAgo((s) => (s >= 59 ? 0 : s + 1)), 1000);
    return () => clearInterval(t);
  }, []);

  const scoped = useMemo(
    () =>
      todayDays().filter((d) => {
        const u = userById(d.userId)!;
        return (!siteId || u.siteIds.includes(siteId)) && (!deptId || u.departmentId === deptId);
      }),
    [siteId, deptId],
  );

  const counts = useMemo(() => {
    const c = {} as Record<Kpi, number>;
    (Object.keys(KPI_FILTER) as Kpi[]).forEach((k) => (c[k] = scoped.filter(KPI_FILTER[k]).length));
    return c;
  }, [scoped]);
  const blockedToday = blockedAttempts.filter((b) => b.serverTime.startsWith(TODAY)).length;

  const rows = scoped
    .filter(KPI_FILTER[kpi])
    .filter((d) => {
      if (!query) return true;
      const u = userById(d.userId)!;
      return `${u.fullName} ${u.employeeCode}`.toLowerCase().includes(query.toLowerCase());
    });
  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const setFilter = (k: Kpi) => {
    setKpi(kpi === k ? "all" : k);
    setPage(1);
  };

  return (
    <>
      <PageHeader
        title="Today dashboard"
        subtitle="Live attendance for all tracked employees"
        breadcrumbs={[{ label: "Dashboard" }]}
        actions={
          <>
            <span className="mr-1 flex items-center gap-1.5 text-[12.5px] text-muted">
              <RefreshCw size={13} className="text-success" /> Auto-refresh · {60 - refreshedAgo}s
            </span>
            <Select value={siteId} onChange={(e) => setSiteId(e.target.value)} className="w-44">
              <option value="">All sites</option>
              {sites.filter((s) => s.status === "ACTIVE").map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </Select>
            <Select value={deptId} onChange={(e) => setDeptId(e.target.value)} className="w-44">
              <option value="">All departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </Select>
            <Button>
              <Download size={16} /> Export
            </Button>
          </>
        }
      />

      {/* KPI cards (each filters the list) */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <KpiCard label="Total tracked" value={counts.all} sub="Active employees today" icon={<Users size={18} />} tone="blue" active={kpi === "all"} onClick={() => setFilter("all")} />
        <KpiCard label="Checked in" value={counts.checkedIn} sub="Currently on site" icon={<LogIn size={18} />} tone="green" active={kpi === "checkedIn"} onClick={() => setFilter("checkedIn")} />
        <KpiCard label="Late" value={counts.late} sub="After grace period" icon={<AlarmClock size={18} />} tone="amber" active={kpi === "late"} onClick={() => setFilter("late")} />
        <KpiCard label="Not yet in" value={counts.notYetIn} sub="No check-in so far" icon={<UserRoundX size={18} />} tone="orange" active={kpi === "notYetIn"} onClick={() => setFilter("notYetIn")} />
        <KpiCard label="Checked out" value={counts.checkedOut} sub="Finished for today" icon={<LogOut size={18} />} tone="navy" active={kpi === "checkedOut"} onClick={() => setFilter("checkedOut")} />
        <KpiCard label="Absent" value={counts.absent} sub="Marked absent" icon={<CircleX size={18} />} tone="red" active={kpi === "absent"} onClick={() => setFilter("absent")} />
        <KpiCard label="Week off / Holiday" value={counts.off} sub="Not expected today" icon={<CalendarDays size={18} />} tone="grey" active={kpi === "off"} onClick={() => setFilter("off")} />
        <Link href="/blocked-attempts" className="block">
          <KpiCard label="Blocked attempts" value={blockedToday} sub="Rejected punches today" icon={<ShieldAlert size={18} />} tone="purple" />
        </Link>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <TrendCard />
          <DepartmentCard />
        </div>
        <LiveFeed tab={feedTab} onTab={setFeedTab} />
      </div>

      {/* Today list */}
      <Card className="mt-6">
        <CardHeader
          title="Today's attendance"
          subtitle={`${rows.length} employees${kpi !== "all" ? " · filtered" : ""}`}
          actions={
            <>
              {kpi !== "all" && (
                <Button variant="ghost" size="sm" onClick={() => setFilter("all")}>
                  Clear filter
                </Button>
              )}
              <SearchInput value={query} onChange={(v) => { setQuery(v); setPage(1); }} placeholder="Search employee" className="w-60" />
            </>
          }
        />
        <Table>
          <thead>
            <tr>
              <Th sortable>Employee</Th>
              <Th>Department</Th>
              <Th>Shift</Th>
              <Th sortable>Check-in</Th>
              <Th>Check-in site</Th>
              <Th sortable>Check-out</Th>
              <Th>Worked</Th>
              <Th sortable>Status</Th>
              <Th>Late by</Th>
              <Th>Selfie</Th>
              <Th className="text-right">Actions</Th>
            </tr>
          </thead>
          <tbody>
            {pageRows.map((d) => {
              const u = userById(d.userId)!;
              const shift = shiftById(d.shiftId)!;
              const late = d.lateMinutes > shift.graceMin;
              return (
                <Tr key={d.id}>
                  <Td>
                    <PersonCell name={u.fullName} sub={u.employeeCode} href={`/users/${u.id}`} />
                  </Td>
                  <Td className="text-muted">{deptById(u.departmentId)?.name}</Td>
                  <Td>
                    <span className="font-medium">{shift.name}</span>
                    <span className="block text-[12px] text-muted">{shift.start}–{shift.end}</span>
                  </Td>
                  <Td className={late ? "font-medium text-[#a86a10]" : ""}>{fmtTime(d.checkInAt)}</Td>
                  <Td className="text-muted">{siteById(d.checkInSiteId)?.name ?? "–"}</Td>
                  <Td>{fmtTime(d.checkOutAt)}</Td>
                  <Td>{d.checkInAt && !d.checkOutAt ? <Badge tone="blue" dot>Live</Badge> : fmtMinutes(d.workedMinutes)}</Td>
                  <Td><StatusBadge status={d.status} /></Td>
                  <Td>{late ? `${d.lateMinutes} min` : "–"}</Td>
                  <Td>{d.checkInPunchId ? <SelfieThumb name={u.fullName} /> : <span className="text-subtle">–</span>}</Td>
                  <Td className="text-right">
                    <LinkButton href={`/attendance/${d.id}`} variant="secondary" size="sm">View day</LinkButton>
                  </Td>
                </Tr>
              );
            })}
            {!pageRows.length && (
              <tr>
                <Td colSpan={11}>
                  <EmptyState icon={<CircleCheck size={28} />} title="No employees match" text="Try another card, site or department." />
                </Td>
              </tr>
            )}
          </tbody>
        </Table>
        <Pagination page={page} pageSize={PAGE_SIZE} total={rows.length} onPage={setPage} />
      </Card>
    </>
  );
}

function TrendCard() {
  const data = useMemo(() => {
    const dates = [...new Set(attendanceDays.map((d) => d.date))].slice(-10);
    return dates.map((date) => {
      const ds = attendanceDays.filter((d) => d.date === date);
      return {
        label: `${fmtWeekday(date)} ${date.slice(8)}`,
        onTime: ds.filter((d) => d.status === "PRESENT").length,
        late: ds.filter((d) => d.status === "LATE").length,
        absent: ds.filter((d) => d.status === "ABSENT").length,
      };
    });
  }, []);
  return (
    <Card>
      <CardHeader
        title="Attendance status"
        subtitle="Last 10 days"
        actions={
          <div className="flex items-center gap-4 text-[12.5px] text-muted">
            <Legend color="#2864c5" label="On time" />
            <Legend color="#e9a23b" label="Late" />
            <Legend color="#d94b55" label="Absent" />
          </div>
        }
      />
      <div className="h-[280px] px-3 py-4">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barGap={3} barCategoryGap="28%">
            <CartesianGrid vertical={false} stroke="#e4e8f0" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#5f6b7e" }} />
            <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#5f6b7e" }} width={32} />
            <Tooltip cursor={{ fill: "#f5f7fb" }} contentStyle={{ borderRadius: 8, border: "1px solid #e4e8f0", fontSize: 13 }} />
            <Bar dataKey="onTime" name="On time" fill="#2864c5" radius={[4, 4, 0, 0]} />
            <Bar dataKey="late" name="Late" fill="#e9a23b" radius={[4, 4, 0, 0]} />
            <Bar dataKey="absent" name="Absent" fill="#d94b55" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="h-2 w-2 rounded-full" style={{ background: color }} />
      {label}
    </span>
  );
}

function DepartmentCard() {
  const today = todayDays();
  return (
    <Card>
      <CardHeader title="By department" subtitle="Today" />
      <div className="grid grid-cols-2 lg:grid-cols-3">
        {departments.map((dept, i) => {
          const ds = today.filter((d) => userById(d.userId)?.departmentId === dept.id);
          const onTime = ds.filter((d) => d.checkInAt && d.status === "PRESENT").length;
          const late = ds.filter((d) => d.status === "LATE").length;
          const absent = ds.filter((d) => !d.checkInAt && d.status !== "WEEK_OFF" && d.status !== "HOLIDAY").length;
          return (
            <div key={dept.id} className={`border-line p-5 ${i % 3 !== 2 ? "lg:border-r" : ""} ${i < 3 ? "border-b" : ""}`}>
              <p className="text-[13px] font-semibold text-primary">{dept.name}</p>
              <div className="mt-3 flex items-center gap-5">
                <span className="text-[30px] font-semibold leading-none tracking-tight">{ds.length}</span>
                <div className="flex-1 space-y-1 border-l border-line pl-4 text-[12.5px]">
                  <Row label="On time" value={onTime} />
                  <Row label="Late" value={late} />
                  <Row label="Not in" value={absent} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between text-muted">
      {label}
      <span className="font-medium text-ink">{String(value).padStart(2, "0")}</span>
    </div>
  );
}

function LiveFeed({ tab, onTab }: { tab: "in" | "ontime" | "late"; onTab: (t: "in" | "ontime" | "late") => void }) {
  const ins = todayDays()
    .filter((d) => d.checkInAt)
    .sort((a, b) => (b.checkInAt! > a.checkInAt! ? 1 : -1));
  const lists = {
    in: ins,
    ontime: ins.filter((d) => d.status === "PRESENT"),
    late: ins.filter((d) => d.status === "LATE"),
  };
  return (
    <Card className="flex max-h-[860px] flex-col">
      <div className="flex items-center justify-between px-5 pt-4">
        <h3 className="text-[15px] font-semibold">Live check-ins</h3>
        <Link href="/punches" className="text-[13px] font-medium text-primary hover:underline">See all</Link>
      </div>
      <Tabs
        className="mt-3 px-5"
        value={tab}
        onChange={onTab}
        tabs={[
          { value: "in", label: "Checked in", count: lists.in.length },
          { value: "ontime", label: "On time", count: lists.ontime.length },
          { value: "late", label: "Late", count: lists.late.length },
        ]}
      />
      <div className="flex-1 divide-y divide-line overflow-y-auto">
        {lists[tab].slice(0, 12).map((d) => {
          const u = userById(d.userId)!;
          const p = punchById(d.checkInPunchId);
          return (
            <Link key={d.id} href={`/attendance/${d.id}`} className="block px-5 py-3.5 hover:bg-[#f9fbfe]">
              <div className="flex items-start justify-between gap-3">
                <PersonCell name={u.fullName} sub={`${u.designation} · ${siteById(d.checkInSiteId)?.name}`} />
                <span className={`flex items-center gap-1.5 text-[12px] font-medium ${d.status === "LATE" ? "text-warning" : "text-primary"}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${d.status === "LATE" ? "bg-warning" : "bg-primary"}`} />
                  {d.status === "LATE" ? "Late" : "On time"}
                </span>
              </div>
              <div className="mt-2 flex items-center gap-4 pl-[46px] text-[12px] text-muted">
                <span>In · <span className="font-medium text-ink">{fmtTime(d.checkInAt)}</span></span>
                <span>Out · <span className="font-medium text-ink">{fmtTime(d.checkOutAt)}</span></span>
                {p?.distanceFromSiteM != null && <span>{Math.round(p.distanceFromSiteM)} m</span>}
              </div>
            </Link>
          );
        })}
      </div>
    </Card>
  );
}
