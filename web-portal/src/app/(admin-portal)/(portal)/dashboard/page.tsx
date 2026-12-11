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
import { StatusBadge } from "@/components/shared/ui/status";
import { LoadState } from "@/components/admin-portal/PageNotice";
import { SelfieImage } from "@/components/admin-portal/SelfieImage";
import { addDays } from "@/components/admin-portal/attendance/utils";
import { downloadFile, listAttendance, loadToday, type BoardRow, type DayRow } from "@/lib/admin-portal/api";
import { useRefData } from "@/lib/admin-portal/ref-data";
import { errorMessage } from "@/lib/api";
import { fmtMinutes, fmtTime, fmtWeekday } from "@/lib/format";
import { useToday } from "@/lib/today";
import { useAsync } from "@/lib/use-async";
import { useDeptScope } from "@/lib/admin-portal/dept-scope";

type Kpi = "all" | "checkedIn" | "late" | "notYetIn" | "checkedOut" | "absent" | "off";

const KPI_FILTER: Record<Kpi, (d: BoardRow) => boolean> = {
  all: () => true,
  checkedIn: (d) => d.state === "CHECKED_IN",
  late: (d) => d.is_late,
  notYetIn: (d) => d.state === "NOT_YET_IN",
  checkedOut: (d) => d.state === "CHECKED_OUT",
  absent: (d) => d.state === "ABSENT",
  off: (d) => d.state === "OFF",
};

const REFRESH_S = 60;

const PAGE_SIZE = 10;

/** W2 — Today dashboard: KPI cards, trend, live activity, department split, today list (auto-refresh 60 s). */
export default function DashboardPage() {
  const [kpi, setKpi] = useState<Kpi>("all");
  const [siteId, setSiteId] = useState("");
  const [deptId, setDeptId] = useDeptScope(); // shared with the top-bar department filter
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [feedTab, setFeedTab] = useState<"in" | "ontime" | "late">("in");
  const [secondsLeft, setSecondsLeft] = useState(REFRESH_S);
  const [exportError, setExportError] = useState("");
  const { sites, departments } = useRefData();
  const filter = { site_id: siteId || undefined, department_id: deptId || undefined };

  // GET /dashboard/today: every tracked employee's state plus the KPI counts.
  const { data, error, loading, reload } = useAsync(() => loadToday(filter), [siteId, deptId]);

  // ADM-02: auto-refresh every 60 s.
  useEffect(() => {
    const tick = setInterval(() => setSecondsLeft((s) => (s <= 1 ? REFRESH_S : s - 1)), 1000);
    const refresh = setInterval(reload, REFRESH_S * 1000);
    return () => {
      clearInterval(tick);
      clearInterval(refresh);
    };
  }, [reload, siteId, deptId]);

  const scoped = useMemo(() => data?.rows ?? [], [data]);
  const c = data?.counts;
  const counts: Record<Kpi, number> = {
    all: c?.total_tracked ?? 0,
    checkedIn: c?.checked_in ?? 0,
    late: c?.late ?? 0,
    notYetIn: c?.not_yet_in ?? 0,
    checkedOut: c?.checked_out ?? 0,
    absent: c?.absent ?? 0,
    off: c?.off ?? 0,
  };
  const blockedToday = c?.blocked_attempts ?? 0;

  const rows = scoped
    .filter(KPI_FILTER[kpi])
    .filter((d) => !query || `${d.user.full_name} ${d.user.employee_code}`.toLowerCase().includes(query.toLowerCase()));

  const exportToday = async () => {
    setExportError("");
    try {
      await downloadFile("/dashboard/today/export", `today_${data?.date ?? "attendance"}.xlsx`, filter);
    } catch (e) {
      setExportError(errorMessage(e, "Couldn't export today's attendance."));
    }
  };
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
              <RefreshCw size={13} className={loading ? "animate-spin text-primary" : "text-success"} /> Auto-refresh · {secondsLeft}s
            </span>
            <Select value={siteId} onChange={(e) => { setSiteId(e.target.value); setPage(1); setSecondsLeft(REFRESH_S); }} className="w-44">
              <option value="">All sites</option>
              {sites.filter((s) => s.status === "ACTIVE").map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </Select>
            <Select value={deptId} onChange={(e) => { setDeptId(e.target.value); setPage(1); setSecondsLeft(REFRESH_S); }} className="w-44">
              <option value="">All departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </Select>
            <Button onClick={exportToday} disabled={!data}>
              <Download size={16} /> Export
            </Button>
          </>
        }
      />

      {exportError && <p role="alert" className="mb-3 text-[13px] text-danger">{exportError}</p>}
      {!data && <LoadState loading={loading} error={error} onRetry={reload} label="today's attendance" />}

      {/* KPI cards (each filters the list) */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <KpiCard label="Total tracked" value={counts.all} sub="Active employees today" icon={<Users size={18} />} tone="blue" active={kpi === "all"} onClick={() => setFilter("all")} />
        <KpiCard label="Checked in" value={counts.checkedIn} sub="Currently on site" icon={<LogIn size={18} />} tone="green" active={kpi === "checkedIn"} onClick={() => setFilter("checkedIn")} />
        <KpiCard label="Late" value={counts.late} sub="After grace period" icon={<AlarmClock size={18} />} tone="amber" active={kpi === "late"} onClick={() => setFilter("late")} />
        <KpiCard label="Not yet in" value={counts.notYetIn} sub="No check-in so far" icon={<UserRoundX size={18} />} tone="orange" active={kpi === "notYetIn"} onClick={() => setFilter("notYetIn")} />
        <KpiCard label="Checked out" value={counts.checkedOut} sub="Finished for today" icon={<LogOut size={18} />} tone="navy" active={kpi === "checkedOut"} onClick={() => setFilter("checkedOut")} />
        <KpiCard label="Absent" value={counts.absent} sub="Marked absent" icon={<CircleX size={18} />} tone="red" active={kpi === "absent"} onClick={() => setFilter("absent")} />
        <KpiCard label="Off today" value={counts.off} sub={c?.on_leave ? `Week off, holiday or leave · ${c.on_leave} on leave` : "Week off or holiday"} icon={<CalendarDays size={18} />} tone="grey" active={kpi === "off"} onClick={() => setFilter("off")} />
        <Link href="/blocked-attempts" className="block">
          <KpiCard label="Blocked attempts" value={blockedToday} sub="Rejected punches today" icon={<ShieldAlert size={18} />} tone="purple" />
        </Link>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <TrendCard siteId={siteId} deptId={deptId} />
          <DepartmentCard rows={scoped} />
        </div>
        <LiveFeed rows={scoped} tab={feedTab} onTab={setFeedTab} />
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
              const u = d.user;
              const late = d.is_late;
              return (
                <Tr key={u.id}>
                  <Td>
                    <PersonCell name={u.full_name} sub={u.employee_code} href={`/users/${u.id}`} />
                  </Td>
                  <Td className="text-muted">{d.department?.name ?? "–"}</Td>
                  <Td>
                    {d.shift ? (
                      <>
                        <span className="font-medium">{d.shift.name}</span>
                        <span className="block text-[12px] text-muted">{d.shift.start}–{d.shift.end}</span>
                      </>
                    ) : (
                      <span className="text-subtle">No shift</span>
                    )}
                  </Td>
                  <Td className={late ? "font-medium text-[#a86a10]" : ""}>{fmtTime(d.check_in_at)}</Td>
                  <Td className="text-muted">{d.check_in_site?.name ?? "–"}</Td>
                  <Td>{fmtTime(d.check_out_at)}</Td>
                  <Td>{d.state === "CHECKED_IN" ? <Badge tone="blue" dot>Live · {fmtMinutes(d.worked_minutes)}</Badge> : d.check_in_at ? fmtMinutes(d.worked_minutes) : "–"}</Td>
                  <Td>{d.status ? <StatusBadge status={d.status} /> : <Badge tone="grey">{STATE_LABEL[d.state]}</Badge>}</Td>
                  <Td>{late ? `${d.late_minutes} min` : "–"}</Td>
                  <Td>{d.selfie_key ? <SelfieImage storageKey={d.selfie_key} name={u.full_name} /> : <span className="text-subtle">–</span>}</Td>
                  <Td className="text-right">
                    {d.attendance_day_id ? (
                      <LinkButton href={`/attendance/${d.attendance_day_id}`} variant="secondary" size="sm">View day</LinkButton>
                    ) : (
                      <span className="text-[12.5px] text-subtle">No record yet</span>
                    )}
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

const STATE_LABEL: Record<BoardRow["state"], string> = {
  CHECKED_IN: "Checked in",
  CHECKED_OUT: "Checked out",
  NOT_YET_IN: "Not yet in",
  ABSENT: "Absent",
  OFF: "Off",
};

/** Last 10 days from GET /attendance (the API has no trend endpoint). */
function TrendCard({ siteId, deptId }: { siteId: string; deptId: string }) {
  const TODAY = useToday();
  const { data: days } = useAsync(
    () =>
      TODAY
        ? listAttendance({ from: addDays(TODAY, -9), to: TODAY, site_id: siteId || undefined, department_id: deptId || undefined })
        : new Promise<DayRow[]>(() => {}),
    [TODAY, siteId, deptId],
  );
  const data = useMemo(() => {
    if (!TODAY) return [];
    return Array.from({ length: 10 }, (_, i) => addDays(TODAY, i - 9)).map((date) => {
      const ds = (days ?? []).filter((d) => d.date === date);
      return {
        label: `${fmtWeekday(date)} ${date.slice(8)}`,
        onTime: ds.filter((d) => d.status === "PRESENT").length,
        late: ds.filter((d) => d.status === "LATE").length,
        absent: ds.filter((d) => d.status === "ABSENT").length,
      };
    });
  }, [TODAY, days]);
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

function DepartmentCard({ rows }: { rows: BoardRow[] }) {
  const depts = useMemo(() => {
    const map = new Map<string, { name: string; rows: BoardRow[] }>();
    rows.forEach((r) => {
      const key = r.department?.id ?? "none";
      const entry = map.get(key) ?? { name: r.department?.name ?? "No department", rows: [] };
      entry.rows.push(r);
      map.set(key, entry);
    });
    return [...map.entries()].sort((a, b) => a[1].name.localeCompare(b[1].name));
  }, [rows]);
  return (
    <Card>
      <CardHeader title="By department" subtitle="Today" />
      {!depts.length ? (
        <EmptyState icon={<Users size={28} />} title="No employees tracked" text="Tracked employees appear here once they're added." />
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3">
          {depts.map(([id, dept], i) => {
            const ds = dept.rows;
            const onTime = ds.filter((d) => d.check_in_at && !d.is_late).length;
            const late = ds.filter((d) => d.is_late).length;
            const notIn = ds.filter((d) => d.state === "NOT_YET_IN" || d.state === "ABSENT").length;
            return (
              <div key={id} className={`border-line p-5 ${i % 3 !== 2 ? "lg:border-r" : ""} ${i < depts.length - (depts.length % 3 || 3) ? "border-b" : ""}`}>
                <p className="text-[13px] font-semibold text-primary">{dept.name}</p>
                <div className="mt-3 flex items-center gap-5">
                  <span className="text-[30px] font-semibold leading-none tracking-tight">{ds.length}</span>
                  <div className="flex-1 space-y-1 border-l border-line pl-4 text-[12.5px]">
                    <Row label="On time" value={onTime} />
                    <Row label="Late" value={late} />
                    <Row label="Not in" value={notIn} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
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

function LiveFeed({ rows, tab, onTab }: { rows: BoardRow[]; tab: "in" | "ontime" | "late"; onTab: (t: "in" | "ontime" | "late") => void }) {
  const ins = rows.filter((d) => d.check_in_at).sort((a, b) => (b.check_in_at! > a.check_in_at! ? 1 : -1));
  const lists = {
    in: ins,
    ontime: ins.filter((d) => !d.is_late),
    late: ins.filter((d) => d.is_late),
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
        {!lists[tab].length && <p className="px-5 py-10 text-center text-[13px] text-muted">No check-ins yet today.</p>}
        {lists[tab].slice(0, 12).map((d) => {
          const u = d.user;
          return (
            <Link key={u.id} href={d.attendance_day_id ? `/attendance/${d.attendance_day_id}` : `/users/${u.id}`} className="block px-5 py-3.5 hover:bg-[#f9fbfe]">
              <div className="flex items-start justify-between gap-3">
                <PersonCell name={u.full_name} sub={[d.department?.name, d.check_in_site?.name].filter(Boolean).join(" · ") || u.employee_code} />
                <span className={`flex items-center gap-1.5 text-[12px] font-medium ${d.is_late ? "text-warning" : "text-primary"}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${d.is_late ? "bg-warning" : "bg-primary"}`} />
                  {d.is_late ? `Late · ${d.late_minutes} min` : "On time"}
                </span>
              </div>
              <div className="mt-2 flex items-center gap-4 pl-[46px] text-[12px] text-muted">
                <span>In · <span className="font-medium text-ink">{fmtTime(d.check_in_at)}</span></span>
                <span>Out · <span className="font-medium text-ink">{fmtTime(d.check_out_at)}</span></span>
              </div>
            </Link>
          );
        })}
      </div>
    </Card>
  );
}
