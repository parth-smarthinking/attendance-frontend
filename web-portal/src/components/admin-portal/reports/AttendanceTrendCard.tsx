"use client";

import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BarChart3 } from "lucide-react";

import { Card, CardHeader } from "@/components/shared/ui";
import { fmtWeekday } from "@/lib/format";
import type { DayRow } from "@/lib/admin-portal/api";

const pct = (n: number, d: number) => (d ? Math.round((n / d) * 1000) / 10 : 0);

/** Attendance trend for the days that have data, plus a summary strip (attendance, avg hours, absenteeism). */
export function AttendanceTrendCard({ dates, days }: { dates: string[]; days: DayRow[] }) {
  const attendanceDays = days;
  const { data, summary } = useMemo(() => {
    const data = dates.map((date) => {
      const ds = attendanceDays.filter((d) => d.date === date && d.status !== "WEEK_OFF" && d.status !== "HOLIDAY");
      const present = ds.filter((d) => d.checkInAt).length;
      return {
        label: `${fmtWeekday(date)} ${date.slice(8)}`,
        attendance: pct(present, ds.length),
        absent: pct(ds.filter((d) => d.status === "ABSENT").length, ds.length),
      };
    });
    const scheduled = attendanceDays.filter((d) => d.status !== "WEEK_OFF" && d.status !== "HOLIDAY");
    const worked = attendanceDays.filter((d) => d.workedMinutes > 0);
    return {
      data,
      summary: {
        attendance: pct(scheduled.filter((d) => d.checkInAt).length, scheduled.length),
        avgHours: worked.length ? worked.reduce((s, d) => s + d.workedMinutes, 0) / worked.length / 60 : 0,
        absent: pct(scheduled.filter((d) => d.status === "ABSENT").length, scheduled.length),
      },
    };
  }, [dates, attendanceDays]);

  return (
    <Card>
      <CardHeader
        title="Attendance trends"
        subtitle={`Last ${dates.length} days · % of scheduled employees`}
        icon={<BarChart3 size={18} />}
        actions={
          <div className="flex items-center gap-4 text-[12.5px] text-muted">
            <Dot color="#2864c5" label="Attendance rate" />
            <Dot color="#d94b55" label="Absenteeism" />
          </div>
        }
      />
      <div className="h-[260px] px-3 py-4">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barGap={2} barCategoryGap="26%">
            <CartesianGrid vertical={false} stroke="#e4e8f0" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11.5, fill: "#5f6b7e" }} interval={0} />
            <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#5f6b7e" }} width={36} unit="%" domain={[0, 100]} />
            <Tooltip
              cursor={{ fill: "#f5f7fb" }}
              formatter={(v) => `${v}%`}
              contentStyle={{ borderRadius: 8, border: "1px solid #e4e8f0", fontSize: 13 }}
            />
            <Bar dataKey="attendance" name="Attendance rate" fill="#2864c5" radius={[4, 4, 0, 0]} />
            <Bar dataKey="absent" name="Absenteeism" fill="#d94b55" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="grid grid-cols-3 gap-4 border-t border-line px-5 py-4">
        <Metric label="Attendance" value={`${summary.attendance}%`} bar={summary.attendance} color="bg-primary" />
        <Metric label="Avg worked hours" value={`${summary.avgHours.toFixed(1)}h`} bar={(summary.avgHours / 9) * 100} color="bg-success" />
        <Metric label="Absenteeism" value={`${summary.absent}%`} bar={summary.absent} color="bg-danger" />
      </div>
    </Card>
  );
}

function Dot({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="h-2 w-2 rounded-full" style={{ background: color }} />
      {label}
    </span>
  );
}

function Metric({ label, value, bar, color }: { label: string; value: string; bar: number; color: string }) {
  return (
    <div>
      <p className="text-[22px] font-semibold leading-7 tracking-tight text-ink">{value}</p>
      <p className="text-[12.5px] text-muted">{label}</p>
      <div className="mt-2 h-1.5 rounded-full bg-porcelain">
        <div className={`h-1.5 rounded-full ${color}`} style={{ width: `${Math.min(100, Math.max(2, bar))}%` }} />
      </div>
    </div>
  );
}
