"use client";

import { FilterBar, Input, Select } from "@/components/shared/ui";
import { fmtDate, humanize } from "@/lib/format";
import { departments, sites } from "@/lib/mock-data";
import type { BlockReason } from "@/lib/types";

import { DATA_DATES, DATA_MONTHS, fmtMonth, trackedUsers, type ReportDef, type ReportFilters } from "./report-defs";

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
  onChange,
}: {
  def: ReportDef;
  filters: ReportFilters;
  onChange: (patch: Partial<ReportFilters>) => void;
}) {
  const has = (k: ReportDef["filters"][number]) => def.filters.includes(k);
  const min = DATA_DATES[0];
  const max = DATA_DATES[DATA_DATES.length - 1];
  return (
    <FilterBar className="items-end">
      {has("date") && (
        <Labeled label="Date">
          <Select value={filters.date} onChange={(e) => onChange({ date: e.target.value })} className="w-44">
            {[...DATA_DATES].reverse().map((d) => (
              <option key={d} value={d}>{fmtDate(d)}</option>
            ))}
          </Select>
        </Labeled>
      )}
      {has("month") && (
        <Labeled label="Month">
          <Select value={filters.month} onChange={(e) => onChange({ month: e.target.value })} className="w-44">
            {DATA_MONTHS.map((m) => (
              <option key={m} value={m}>{fmtMonth(m)}</option>
            ))}
          </Select>
        </Labeled>
      )}
      {has("range") && (
        <>
          <Labeled label="From">
            <Input type="date" min={min} max={filters.to} value={filters.from} onChange={(e) => e.target.value && onChange({ from: e.target.value })} className="w-40" />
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
            {trackedUsers.map((u) => (
              <option key={u.id} value={u.id}>{u.fullName} · {u.employeeCode}</option>
            ))}
          </Select>
        </Labeled>
      )}
    </FilterBar>
  );
}
