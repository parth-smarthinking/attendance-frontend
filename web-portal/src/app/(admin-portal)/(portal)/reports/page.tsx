"use client";

import { useMemo, useState } from "react";
import { AlarmClock, CircleCheck, Clock3, FileSpreadsheet, Info, LoaderCircle, Printer, RotateCcw, UserRoundX, X } from "lucide-react";

import { PageHeader } from "@/components/shared/layout/PageHeader";
import { AttendanceTrendCard } from "@/components/admin-portal/reports/AttendanceTrendCard";
import { ExportHistory, MOCK_EXPORTS, type ExportEntry } from "@/components/admin-portal/reports/ExportHistory";
import { ReportFiltersBar } from "@/components/admin-portal/reports/ReportFiltersBar";
import { ReportPicker } from "@/components/admin-portal/reports/ReportPicker";
import { ReportPreview, StatusLegend } from "@/components/admin-portal/reports/ReportPreview";
import {
  buildReport,
  DATA_DATES,
  DEFAULT_FILTERS,
  describeFilters,
  downloadCsv,
  EXPORT_QUEUE_THRESHOLD,
  reportDef,
  reportFilename,
  type ReportFilters,
  type ReportType,
} from "@/components/admin-portal/reports/report-defs";
import { Button, Card, CardHeader, KpiCard } from "@/components/shared/ui";
import { cn } from "@/lib/cn";
import { fmtDate } from "@/lib/format";
import { getCurrentAdmin } from "@/lib/admin-portal/session";
import { todayDays } from "@/lib/mock-data";

const PAGE_SIZE = 20;

type Notice = { tone: "success" | "info"; text: string } | null;

/** W15 — Reports: picker, filters, preview with BRD columns, XLSX/PDF export, export history. */
export default function ReportsPage() {
  const [type, setType] = useState<ReportType>("daily");
  const [filters, setFilters] = useState<ReportFilters>(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  const [exports, setExports] = useState<ExportEntry[]>(MOCK_EXPORTS);
  const [notice, setNotice] = useState<Notice>(null);

  const def = reportDef(type);
  const result = useMemo(() => buildReport(type, filters), [type, filters]);
  const filtersLabel = describeFilters(type, filters);

  const insights = useMemo(() => {
    const today = todayDays();
    const worked = today.filter((d) => d.workedMinutes > 0);
    return {
      present: today.filter((d) => d.checkInAt).length,
      absent: today.filter((d) => !d.checkInAt && d.status !== "WEEK_OFF" && d.status !== "HOLIDAY").length,
      late: today.filter((d) => d.status === "LATE").length,
      avgHours: worked.length ? (worked.reduce((s, d) => s + d.workedMinutes, 0) / worked.length / 60).toFixed(1) : "–",
    };
  }, []);

  const selectReport = (t: ReportType) => {
    setType(t);
    setPage(1);
    setNotice(null);
  };
  const patchFilters = (patch: Partial<ReportFilters>) => {
    setFilters((f) => ({ ...f, ...patch }));
    setPage(1);
  };

  /** POST /reports/export — small exports return the file directly, larger ones are queued (BRD RPT). */
  const runExport = (t: ReportType, f: ReportFilters, format: "XLSX" | "PDF") => {
    const res = t === type && f === filters ? result : buildReport(t, f);
    const queued = res.rows.length > EXPORT_QUEUE_THRESHOLD;
    const entry: ExportEntry = {
      id: `ex-${Date.now()}`,
      reportType: t,
      format,
      filters: f,
      filtersLabel: describeFilters(t, f),
      status: queued ? "QUEUED" : "DONE",
      rowCount: res.rows.length,
      requestedBy: getCurrentAdmin().name,
      createdAt: new Date().toISOString(),
    };
    setExports((list) => [entry, ...list]);
    const title = reportDef(t).title;
    if (queued) {
      setNotice({
        tone: "info",
        text: `${title} has ${res.rows.length.toLocaleString("en-IN")} rows, so the ${format} export was queued as a background job. It will appear under Exports when ready.`,
      });
      return;
    }
    if (format === "XLSX") {
      downloadCsv(reportFilename(t, f), res);
      setNotice({ tone: "success", text: `${title} downloaded (${res.rows.length} rows). Demo: the XLSX export is a CSV file until the API is connected.` });
    } else {
      setNotice({ tone: "success", text: `${title} sent to the print dialog. Choose "Save as PDF" to keep a copy.` });
      window.print();
    }
  };

  const quickExport = (t: ReportType) => {
    selectReport(t);
    runExport(t, DEFAULT_FILTERS, "XLSX");
  };

  const downloadEntry = (e: ExportEntry) => {
    const res = buildReport(e.reportType, e.filters);
    downloadCsv(reportFilename(e.reportType, e.filters), res);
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
        <KpiCard label="Absent today" value={insights.absent} sub="No check-in, not off" icon={<UserRoundX size={18} />} tone="red" />
        <KpiCard label="Late arrivals" value={insights.late} sub="After grace period" icon={<AlarmClock size={18} />} tone="amber" />
        <KpiCard label="Avg hours" value={insights.avgHours} sub="Worked, checked-out today" icon={<Clock3 size={18} />} tone="blue" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_420px]">
        <AttendanceTrendCard />
        <ReportPicker value={type} onSelect={selectReport} onQuickExport={quickExport} />
      </div>

      {notice && (
        <div
          role="status"
          className={cn(
            "mt-6 flex items-start gap-3 rounded-[var(--radius-card)] border px-4 py-3 text-[13.5px]",
            notice.tone === "success" ? "border-success/30 bg-success-soft text-[#0f7a58]" : "border-primary/25 bg-primary-soft text-navy",
          )}
        >
          {notice.tone === "success" ? <CircleCheck size={18} className="mt-0.5 shrink-0" /> : <LoaderCircle size={18} className="mt-0.5 shrink-0" />}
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
              {filtersLabel} · <span className="font-medium text-ink">{result.rows.length.toLocaleString("en-IN")}</span> rows
              {result.rows.length > EXPORT_QUEUE_THRESHOLD && " · export will run as a background job"}
            </>
          }
          icon={<def.icon size={18} />}
          actions={
            <>
              <Button variant="ghost" size="sm" onClick={() => patchFilters(DEFAULT_FILTERS)}>
                <RotateCcw size={14} /> Reset filters
              </Button>
              <Button variant="secondary" onClick={() => runExport(type, filters, "PDF")} disabled={!result.rows.length}>
                <Printer size={16} /> Export PDF
              </Button>
              <Button onClick={() => runExport(type, filters, "XLSX")} disabled={!result.rows.length}>
                <FileSpreadsheet size={16} /> Export XLSX
              </Button>
            </>
          }
        />
        <ReportFiltersBar def={def} filters={filters} onChange={patchFilters} />
        {(type === "muster" || type === "payroll") && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-[#f9fbfe] px-4 py-2.5">
            <span className="flex items-center gap-2 text-[12.5px] text-muted">
              <Info size={14} className="text-primary" />
              {type === "muster"
                ? `Demo data covers ${DATA_DATES.length} days (${fmtDate(DATA_DATES[0])} – ${fmtDate(DATA_DATES[DATA_DATES.length - 1])}); other days show "–".`
                : "Payable days = Present + Late + (Half day x 0.5) + Week off + Holiday + Missed checkout."}
            </span>
            {type === "muster" && <StatusLegend />}
          </div>
        )}
        <ReportPreview result={result} page={page} pageSize={PAGE_SIZE} onPage={setPage} />
        <p className="border-t border-line px-4 py-2.5 text-[12px] text-muted">
          Demo export: XLSX downloads a CSV with the same columns; PDF opens the browser print dialog. Exports above{" "}
          {EXPORT_QUEUE_THRESHOLD.toLocaleString("en-IN")} rows are queued as a background job.
        </p>
      </Card>

      <div className="mt-6">
        <ExportHistory entries={exports} onDownload={downloadEntry} />
      </div>
    </>
  );
}
