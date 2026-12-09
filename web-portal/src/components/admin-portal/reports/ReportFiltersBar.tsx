"use client";

import { FilterBar, Input, Select } from "@/components/shared/ui";
import { fmtDate, humanize } from "@/lib/format";
import type { BlockReason, Department, Site, User } from "@/lib/types";

import { fmtMonth, type ReportDef, type ReportFilters } from "./report-defs";

/** This month and the 23 before it, newest first. */
function lastMonths(today: string) {
  const [y, m] = today.split("-").map(Number);
  return Array.from({ length: 24 }, (_, i) => {
    const d = new Date(Date.UTC(y, m - 1 - i, 1));
    return d.toISOString().slice(0, 7);
  });
}

const REASONS: BlockReason[] = [
  "LOCATION_OFF",
  "PERMISSION_DENIED",
  "MOCK_LOCATION",
  "STALE_LOCATION",
  "LOW_ACCURACY",
  "OUTSIDE_GEOFENCE",
  "OUTSIDE_SHIFT_WINDOW",
  "DEVICE_NOT_APPROVED",
  "DEVICE_COMPROMISED",
  "ALREADY_CHECKED_IN",
  "NOT_CHECKED_IN",
  "SELFIE_REQUIRED",
  "SELFIE_INVALID",
];

function Labeled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[12px] font-medium text-muted">{label}</span>
      {children}
    </label>
  );
}

/** Filters relevant to the selected report (BRD 7.7 query params). */
export function ReportFiltersBar({
  def,
  filters,
  today,
  sites,
  departments,
  users,
  onChange,
}: {
  def: ReportDef;
  filters: ReportFilters;
  today: string;
  sites: Site[];
  departments: Department[];
  users: User[];
  onChange: (patch: Partial<ReportFilters>) => void;
}) {
  const has = (k: ReportDef["filters"][number]) => def.filters.includes(k);
  const max = today;
  return (
    <FilterBar className="items-end">
      {has("date") && (
        <Labeled label="Date">
          <Input type="date" max={max} value={filters.date} onChange={(e) => e.target.value && onChange({ date: e.target.value })} className="w-44" title={fmtDate(filters.date)} />
        </Labeled>
      )}
      {has("month") && (
        <Labeled label="Month">
          <Select value={filters.month} onChange={(e) => onChange({ month: e.target.value })} className="w-44">
            {lastMonths(today).map((m) => (
              <option key={m} value={m}>{fmtMonth(m)}</option>
            ))}
          </Select>
        </Labeled>
      )}
      {has("range") && (
        <>
          <Labeled label="From">
            <Input type="date" max={filters.to} value={filters.from} onChange={(e) => e.target.value && onChange({ from: e.target.value })} className="w-40" />
          </Labeled>
          <Labeled label="To">
            <Input type="date" min={filters.from} max={max} value={filters.to} onChange={(e) => e.target.value && onChange({ to: e.target.value })} className="w-40" />
          </Labeled>
        </>
      )}
      {has("site") && (
        <Labeled label="Site">
          <Select value={filters.siteId} onChange={(e) => onChange({ siteId: e.target.value })} className="w-48">
            <option value="">All sites</option>
            {sites.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </Select>
        </Labeled>
      )}
      {has("dept") && (
        <Labeled label="Department">
          <Select value={filters.deptId} onChange={(e) => onChange({ deptId: e.target.value })} className="w-48">
            <option value="">All departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </Select>
        </Labeled>
      )}
      {has("reason") && (
        <Labeled label="Reason">
          <Select value={filters.reason} onChange={(e) => onChange({ reason: e.target.value })} className="w-52">
            <option value="">All reasons</option>
            {REASONS.map((r) => (
              <option key={r} value={r}>{humanize(r)}</option>
            ))}
          </Select>
        </Labeled>
      )}
      {has("user") && (
        <Labeled label="Employee">
          <Select value={filters.userId} onChange={(e) => onChange({ userId: e.target.value })} className="w-56">
            <option value="">All employees</option>
            {users.filter((u) => u.isAttendanceTracked).map((u) => (
              <option key={u.id} value={u.id}>{u.fullName} · {u.employeeCode}</option>
            ))}
          </Select>
        </Labeled>
      )}
    </FilterBar>
  );
}
