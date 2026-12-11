"use client";

import { useEffect, useMemo, useState } from "react";
import { AlarmClock, CircleAlert, CircleCheck, Clock3, FileSpreadsheet, Info, LoaderCircle, Printer, RotateCcw, UserRoundX, X } from "lucide-react";

import { PageHeader } from "@/components/shared/layout/PageHeader";
import { AttendanceTrendCard } from "@/components/admin-portal/reports/AttendanceTrendCard";
import { ExportHistory, type ExportEntry } from "@/components/admin-portal/reports/ExportHistory";
import { ReportFiltersBar } from "@/components/admin-portal/reports/ReportFiltersBar";
import { ReportPicker } from "@/components/admin-portal/reports/ReportPicker";
import { ReportPreview, StatusLegend } from "@/components/admin-portal/reports/ReportPreview";
import {
  defaultFilters,
  describeFilters,
  reportDef,
  reportFilename,
  toApiFilters,
  toResult,
  type ReportFilters,
  type ReportType,
} from "@/components/admin-portal/reports/report-defs";
import { addDays } from "@/components/admin-portal/attendance/utils";
import { LoadState } from "@/components/admin-portal/PageNotice";
import { Button, Card, CardHeader, KpiCard } from "@/components/shared/ui";
import { cn } from "@/lib/cn";
import { exportReport, getReportExport, listAttendance, listUsers, loadToday, previewReport, type DayRow } from "@/lib/admin-portal/api";
import { useRefData } from "@/lib/admin-portal/ref-data";
import { getCurrentAdmin } from "@/lib/admin-portal/session";
import { errorMessage } from "@/lib/api";
import { useToday } from "@/lib/today";
import { useAsync } from "@/lib/use-async";
import { useDeptScope } from "@/lib/admin-portal/dept-scope";

const PAGE_SIZE = 20;

type Notice = { tone: "success" | "info" | "error"; text: string } | null;

const TREND_DAYS = 14;
const POLL_MS = 4000;

/** W15 — Reports: picker, filters, server preview with BRD columns, XLSX/PDF export via the API. */
export default function ReportsPage() {
  const TODAY = useToday();
  const [type, setType] = useState<ReportType>("daily");
  const [filterEdits, setFilters] = useState<ReportFilters | null>(null);
  const [deptScope, setDeptScope] = useDeptScope(); // the department comes from the top-bar filter
  const filters = useMemo(() => {
    const base = filterEdits ?? (TODAY ? defaultFilters(TODAY) : null);
    return base ? { ...base, deptId: deptScope } : null;
  }, [filterEdits, TODAY, deptScope]);
  const [page, setPage] = useState(1);
  const [exports, setExports] = useState<ExportEntry[]>([]);
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState(false);
  const { sites, departments, siteById, deptById } = useRefData();
  const { data: users } = useAsync(listUsers, []);
  const names = {
    site: (id: string) => siteById(id)?.name,
    dept: (id: string) => deptById(id)?.name,
    user: (id: string) => users?.find((u) => u.id === id)?.fullName,
  };

  const def = reportDef(type);
  const query = filters ? toApiFilters(type, filters) : null;
  const preview = useAsync(
    () => (query ? previewReport(def.path, query, page, PAGE_SIZE).then(toResult) : new Promise<never>(() => {})),
    [type, query, page],
  );
  const result = preview.data;
  const filtersLabel = filters ? describeFilters(type, filters, names) : "";

  // Insight tiles and trend: today's board plus the last 14 days of attendance.
  const today = useAsync(() => loadToday({}), []);
  const trendDates = useMemo(() => (TODAY ? Array.from({ length: TREND_DAYS }, (_, i) => addDays(TODAY, i - TREND_DAYS + 1)) : []), [TODAY]);
  const trend = useAsync(
    () => (TODAY ? listAttendance({ from: trendDates[0], to: TODAY }) : new Promise<DayRow[]>(() => {})),
    [TODAY],
  );
  const insights = useMemo(() => {
    const rows = today.data?.rows ?? [];
    const c = today.data?.counts;
    const worked = rows.filter((r) => r.check_out_at && r.worked_minutes > 0);
    return {
      present: c?.present_today ?? 0,
      absent: (c?.absent ?? 0) + (c?.not_yet_in ?? 0),
      late: c?.late ?? 0,
      avgHours: worked.length ? (worked.reduce((s, r) => s + r.worked_minutes, 0) / worked.length / 60).toFixed(1) : "–",
    };
  }, [today.data]);

  // Poll queued exports until they finish.
  const pending = exports.filter((e) => e.status === "QUEUED" || e.status === "PROCESSING").map((e) => e.id);
  const pendingKey = pending.join(",");
  useEffect(() => {
    if (!pendingKey) return;
    const t = setInterval(async () => {
      for (const id of pendingKey.split(",")) {
        try {
          const st = await getReportExport(id);
          setExports((list) =>
            list.map((e) => (e.id === id ? { ...e, status: st.status, rowCount: st.row_count, error: st.error, downloadUrl: st.download_url } : e)),
          );
        } catch {
          /* try again on the next tick */
        }
      }
    }, POLL_MS);
    return () => clearInterval(t);
  }, [pendingKey]);

  const selectReport = (t: ReportType) => {
    setType(t);
    setPage(1);
    setNotice(null);
  };
  const patchFilters = (patch: Partial<ReportFilters>) => {
    if (!filters) return;
    if (patch.deptId !== undefined) setDeptScope(patch.deptId);
    setFilters({ ...filters, ...patch });
    setPage(1);
  };

  /** POST /reports/export: small exports return the file directly, larger ones are queued (BRD RPT-07). */
  const runExport = async (t: ReportType, f: ReportFilters, format: "XLSX" | "PDF") => {
    const title = reportDef(t).title;
    setBusy(true);
    try {
      const out = await exportReport(t, format, toApiFilters(t, f), reportFilename(t, f, format));
      const entry: ExportEntry = {
        id: out.queued ? out.id : `local-${Date.now()}`,
        reportType: t,
        format,
        filters: f,
        filtersLabel: describeFilters(t, f, names),
        status: out.queued ? "QUEUED" : "DONE",
        rowCount: null,
        requestedBy: getCurrentAdmin().name,
        createdAt: new Date().toISOString(),
      };
      setExports((list) => [entry, ...list]);
      setNotice(
        out.queued
          ? { tone: "info", text: `${title} is large, so the ${format} export runs in the background. It will appear under Exports when ready.` }
          : { tone: "success", text: `${title} downloaded as ${format}.` },
      );
    } catch (e) {
      setNotice({ tone: "error", text: errorMessage(e, `Couldn't export ${title}.`) });
    } finally {
      setBusy(false);
    }
  };

  const quickExport = (t: ReportType) => {
    if (!TODAY) return;
    selectReport(t);
    setFilters(defaultFilters(TODAY));
    void runExport(t, { ...defaultFilters(TODAY), deptId: deptScope }, "XLSX");
  };

  const downloadEntry = (e: ExportEntry) => {
    if (e.downloadUrl) window.open(e.downloadUrl, "_blank", "noopener");
  };

  return (
    <>
      <PageHeader
        title="Reports"
        subtitle="Preview and export attendance reports as XLSX or PDF"
        breadcrumbs={[{ label: "Reports" }]}
      />

      {/* Insight tiles */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <KpiCard label="Present today" value={insights.present} sub="Checked in so far" icon={<CircleCheck size={18} />} tone="green" />
        <KpiCard label="Absent today" value={insights.absent} sub="Not in yet or marked absent" icon={<UserRoundX size={18} />} tone="red" />
        <KpiCard label="Late arrivals" value={insights.late} sub="After grace period" icon={<AlarmClock size={18} />} tone="amber" />
        <KpiCard label="Avg hours" value={insights.avgHours} sub="Worked, checked-out today" icon={<Clock3 size={18} />} tone="blue" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_420px]">
        <AttendanceTrendCard dates={trendDates} days={trend.data ?? []} />
        <ReportPicker value={type} onSelect={selectReport} onQuickExport={quickExport} />
      </div>

      {notice && (
        <div
          role="status"
          className={cn(
            "mt-6 flex items-start gap-3 rounded-[var(--radius-card)] border px-4 py-3 text-[13.5px]",
            notice.tone === "success"
              ? "border-success/30 bg-success-soft text-[#0f7a58]"
              : notice.tone === "error"
                ? "border-danger/30 bg-danger-soft text-danger"
                : "border-primary/25 bg-primary-soft text-navy",
          )}
        >
          {notice.tone === "success" ? (
            <CircleCheck size={18} className="mt-0.5 shrink-0" />
          ) : notice.tone === "error" ? (
            <CircleAlert size={18} className="mt-0.5 shrink-0" />
          ) : (
            <LoaderCircle size={18} className="mt-0.5 shrink-0" />
          )}
          <span className="flex-1">{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss" className="opacity-70 hover:opacity-100">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Filters + preview */}
      <Card className="mt-6">
        <CardHeader
          title={`${def.title} · preview`}
          subtitle={
            <>
              {filtersLabel}
              {result && (
                <>
                  {" "}· <span className="font-medium text-ink">{result.total.toLocaleString("en-IN")}</span> rows
                  {result.total > 5000 && " · export will run as a background job"}
                </>
              )}
            </>
          }
          icon={<def.icon size={18} />}
          actions={
            <>
              <Button variant="ghost" size="sm" onClick={() => { setFilters(null); setDeptScope(""); setPage(1); }}>
                <RotateCcw size={14} /> Reset filters
              </Button>
              <Button variant="secondary" onClick={() => filters && runExport(type, filters, "PDF")} disabled={!result?.total || busy}>
                <Printer size={16} /> Export PDF
              </Button>
              <Button onClick={() => filters && runExport(type, filters, "XLSX")} disabled={!result?.total || busy}>
                <FileSpreadsheet size={16} /> Export XLSX
              </Button>
            </>
          }
        />
        {filters && (
          <ReportFiltersBar
            def={def}
            filters={filters}
            today={TODAY}
            sites={sites}
            departments={departments}
            users={users ?? []}
            onChange={patchFilters}
          />
        )}
        {(type === "muster" || type === "payroll") && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-[#f9fbfe] px-4 py-2.5">
            <span className="flex items-center gap-2 text-[12.5px] text-muted">
              <Info size={14} className="text-primary" />
              {type === "muster"
                ? "One letter per day; days with no record show \"–\"."
                : "Payable days = Present + Late + (Half day x 0.5) + Week off + Holiday + Missed checkout."}
            </span>
            {type === "muster" && <StatusLegend />}
          </div>
        )}
        {result ? (
          <ReportPreview result={result} page={page} pageSize={PAGE_SIZE} onPage={setPage} />
        ) : (
          <div className="p-4">
            <LoadState loading={preview.loading || !filters} error={preview.error} onRetry={preview.reload} label="the report" />
          </div>
        )}
        <p className="border-t border-line px-4 py-2.5 text-[12px] text-muted">
          The server builds the XLSX and PDF files. Exports above 5,000 rows are queued as a background job.
        </p>
      </Card>

      <div className="mt-6">
        <ExportHistory entries={exports} onDownload={downloadEntry} />
      </div>
    </>
  );
}
