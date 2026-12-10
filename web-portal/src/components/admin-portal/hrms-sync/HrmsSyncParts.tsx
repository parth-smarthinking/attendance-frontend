"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CircleAlert, CircleCheck, CircleMinus, Eye, FileSpreadsheet, Lock, RotateCcw, Rows3, UserMinus, UserPen, UserPlus } from "lucide-react";

import { Card, EmptyState, KpiCard, Pagination, Table, Tabs, Td, Th, Tr } from "@/components/shared/ui";
import { HRMS_RESULT_META, HRMS_SOURCE_LABEL, HrmsResultBadge, HrmsRunStatusBadge } from "@/components/shared/ui/status";
import { fmtDateTime, fmtRole } from "@/lib/format";
import type { HrmsRowResult, HrmsSyncCounts, HrmsSyncRun } from "@/lib/types";

const ROWS_PAGE = 15;
const RUNS_PAGE = 10;

/** Shown to anyone below Super Admin who opens an HRMS sync URL directly. */
export function SuperAdminOnly({ name, role }: { name: string; role: string }) {
  return (
    <Card className="flex flex-col items-center gap-3 px-6 py-14 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-warning-soft text-warning">
        <Lock size={22} />
      </span>
      <p className="text-[15px] font-semibold text-ink">Only Super Admin can use HRMS sync</p>
      <p className="max-w-md text-[13px] text-muted">
        You are signed in as <span className="font-medium text-ink">{name}</span> ({fmtRole(role)}). Ask a Super Admin to upload the HR file or to check the sync history.
      </p>
    </Card>
  );
}

/** The outcome counts of one run, as KPI cards. */
export function RunCounts({ counts }: { counts: HrmsSyncCounts }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 xl:grid-cols-7">
      <KpiCard label="Created" value={counts.created} icon={<UserPlus size={17} />} tone="green" />
      <KpiCard label="Updated" value={counts.updated} icon={<UserPen size={17} />} tone="blue" />
      <KpiCard label="Deactivated" value={counts.deactivated} icon={<UserMinus size={17} />} tone="orange" />
      <KpiCard label="Reactivated" value={counts.reactivated} icon={<RotateCcw size={17} />} tone="purple" />
      <KpiCard label="Unchanged" value={counts.unchanged} icon={<CircleMinus size={17} />} tone="grey" />
      <KpiCard label="Errors" value={counts.errors} icon={<CircleAlert size={17} />} tone="red" />
      <KpiCard label="Total rows" value={counts.totalRows} icon={<Rows3 size={17} />} tone="navy" />
    </div>
  );
}

/** Banner at the top of a run: completed with or without errors, or failed. */
export function RunBanner({ run }: { run: HrmsSyncRun }) {
  if (run.status === "FAILED") {
    return (
      <div role="alert" className="flex items-start gap-3 rounded-[var(--radius-card)] border border-danger/30 bg-danger-soft px-5 py-4 text-[13.5px] text-[#b3343e]">
        <CircleAlert size={20} className="mt-0.5 shrink-0" />
        <span>
          <span className="font-semibold">The sync failed and nothing was changed.</span> {run.error}
        </span>
      </div>
    );
  }
  const changed = run.counts.created + run.counts.updated + run.counts.deactivated + run.counts.reactivated;
  return run.counts.errors > 0 ? (
    <div className="flex items-start gap-3 rounded-[var(--radius-card)] border border-warning/30 bg-warning-soft px-5 py-4 text-[13.5px] text-[#a86a10]">
      <CircleAlert size={20} className="mt-0.5 shrink-0" />
      <span>
        <span className="font-semibold">Sync finished with {run.counts.errors} {run.counts.errors === 1 ? "error" : "errors"}.</span> {changed} {changed === 1 ? "user was" : "users were"} changed. Rows with errors were skipped: fix them in the HR file and sync it again.
      </span>
    </div>
  ) : (
    <div className="flex items-start gap-3 rounded-[var(--radius-card)] border border-success/40 bg-success-soft px-5 py-4 text-[13.5px] text-[#0f7a58]">
      <CircleCheck size={20} className="mt-0.5 shrink-0" />
      <span>
        <span className="font-semibold">Sync finished with no errors.</span> {changed} {changed === 1 ? "user was" : "users were"} changed out of {run.counts.totalRows} rows.
      </span>
    </div>
  );
}

type RowFilter = "ALL" | HrmsRowResult;

/** Per-row results of a run, filterable by result. */
export function RunRowsTable({ run }: { run: HrmsSyncRun }) {
  const [filter, setFilter] = useState<RowFilter>(run.counts.errors > 0 ? "ERROR" : "ALL");
  const [page, setPage] = useState(1);
  const rows = useMemo(() => run.rows.filter((r) => filter === "ALL" || r.result === filter), [run.rows, filter]);
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / ROWS_PAGE)));
  const shown = rows.slice((current - 1) * ROWS_PAGE, current * ROWS_PAGE);
  const count = (r: HrmsRowResult) => run.rows.filter((x) => x.result === r).length;
  const pick = (f: RowFilter) => {
    setFilter(f);
    setPage(1);
  };

  return (
    <Card>
      <Tabs
        className="overflow-x-auto px-4 pt-3"
        value={filter}
        onChange={pick}
        tabs={[
          { value: "ALL" as RowFilter, label: "All", count: run.rows.length },
          ...(Object.keys(HRMS_RESULT_META) as HrmsRowResult[]).map((r) => ({ value: r as RowFilter, label: HRMS_RESULT_META[r].label, count: count(r) })),
        ]}
      />
      {shown.length === 0 ? (
        <EmptyState icon={<FileSpreadsheet size={26} />} title="No rows" text={run.rows.length ? "No row has this result." : "This run has no rows to show."} />
      ) : (
        <Table>
          <thead>
            <tr>
              <Th className="w-20">Row</Th>
              <Th className="w-36">Emp code</Th>
              <Th className="w-36">Result</Th>
              <Th>Message</Th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <Tr key={r.row}>
                <Td className="tabular-nums text-muted">{r.row}</Td>
                <Td className="font-medium text-ink">{r.employeeCode || "–"}</Td>
                <Td>
                  <HrmsResultBadge result={r.result} />
                </Td>
                <Td className={r.result === "ERROR" ? "text-[#b3343e]" : "text-muted"}>{r.message ?? "–"}</Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      )}
      <Pagination page={current} pageSize={ROWS_PAGE} total={rows.length} onPage={setPage} />
    </Card>
  );
}

/** Run history, newest first. */
export function RunsTable({ runs }: { runs: HrmsSyncRun[] }) {
  const [page, setPage] = useState(1);
  const current = Math.min(page, Math.max(1, Math.ceil(runs.length / RUNS_PAGE)));
  const shown = runs.slice((current - 1) * RUNS_PAGE, current * RUNS_PAGE);
  const num = (n: number, tone?: string) => <Td className={`text-right tabular-nums ${n && tone ? tone : n ? "text-ink" : "text-subtle"}`}>{n}</Td>;

  return (
    <Card>
      {shown.length === 0 ? (
        <EmptyState icon={<FileSpreadsheet size={26} />} title="No sync runs yet" text="Upload an HR file above, or wait for the nightly pickup." />
      ) : (
        <Table>
          <thead>
            <tr>
              <Th>Started</Th>
              <Th>Source</Th>
              <Th>File</Th>
              <Th>Status</Th>
              <Th className="text-right">Created</Th>
              <Th className="text-right">Updated</Th>
              <Th className="text-right">Deactivated</Th>
              <Th className="text-right">Reactivated</Th>
              <Th className="text-right">Errors</Th>
              <Th className="text-right">Total rows</Th>
              <Th className="text-right">Actions</Th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <Tr key={r.id}>
                <Td className="whitespace-nowrap">{fmtDateTime(r.startedAt)}</Td>
                <Td className="whitespace-nowrap">
                  {HRMS_SOURCE_LABEL[r.source]}
                  {r.startedBy && <span className="block text-[12px] text-muted">{r.startedBy}</span>}
                </Td>
                <Td className="max-w-56 truncate">
                  <span title={r.fileName}>{r.fileName}</span>
                </Td>
                <Td>
                  <HrmsRunStatusBadge status={r.status} />
                </Td>
                {num(r.counts.created)}
                {num(r.counts.updated)}
                {num(r.counts.deactivated)}
                {num(r.counts.reactivated)}
                {num(r.counts.errors, "font-semibold text-danger")}
                {num(r.counts.totalRows)}
                <Td className="text-right">
                  <Link href={`/hrms-sync/${r.id}`} className="inline-flex items-center gap-1.5 text-[13px] font-medium text-primary hover:underline">
                    <Eye size={15} /> View
                  </Link>
                </Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      )}
      <Pagination page={current} pageSize={RUNS_PAGE} total={runs.length} onPage={setPage} />
    </Card>
  );
}
