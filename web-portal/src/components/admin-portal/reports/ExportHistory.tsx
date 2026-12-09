"use client";

import { Download, History } from "lucide-react";

import { Badge, Button, Card, CardHeader, Table, Td, Th, Tr, type Tone } from "@/components/shared/ui";
import { fmtDateTime } from "@/lib/format";
import { DEFAULT_FILTERS, reportDef, type ReportFilters, type ReportType } from "./report-defs";

export type ExportStatus = "QUEUED" | "RUNNING" | "DONE" | "FAILED";

/** Mirrors the report_exports table (BRD 6.16). */
export interface ExportEntry {
  id: string;
  reportType: ReportType;
  format: "XLSX" | "PDF";
  filters: ReportFilters;
  filtersLabel: string;
  status: ExportStatus;
  rowCount: number;
  requestedBy: string;
  createdAt: string;
  error?: string;
}

const STATUS_TONE: Record<ExportStatus, Tone> = { QUEUED: "grey", RUNNING: "blue", DONE: "green", FAILED: "red" };

export const MOCK_EXPORTS: ExportEntry[] = [
  {
    id: "ex-1046", reportType: "punch_audit", format: "XLSX", filters: { ...DEFAULT_FILTERS, from: "2026-09-01" },
    filtersLabel: "01 Sep – 08 Dec · All employees", status: "RUNNING", rowCount: 18420, requestedBy: "Neha Vyas", createdAt: "2026-12-08T05:48:00Z",
  },
  {
    id: "ex-1045", reportType: "muster", format: "PDF", filters: { ...DEFAULT_FILTERS, month: "2026-11" },
    filtersLabel: "November 2026 · All sites", status: "QUEUED", rowCount: 6120, requestedBy: "Siddhi Kapoor", createdAt: "2026-12-08T05:46:00Z",
  },
  {
    id: "ex-1044", reportType: "payroll", format: "XLSX", filters: { ...DEFAULT_FILTERS, month: "2026-11" },
    filtersLabel: "November 2026 · All sites", status: "DONE", rowCount: 32, requestedBy: "Neha Vyas", createdAt: "2026-12-08T04:10:00Z",
  },
  {
    id: "ex-1043", reportType: "blocked", format: "PDF", filters: DEFAULT_FILTERS,
    filtersLabel: "25 Nov – 08 Dec", status: "FAILED", rowCount: 0, requestedBy: "Neha Vyas", createdAt: "2026-12-07T12:31:00Z", error: "Storage upload timed out",
  },
  {
    id: "ex-1042", reportType: "daily", format: "XLSX", filters: { ...DEFAULT_FILTERS, date: "2026-12-07" },
    filtersLabel: "07 Dec 2026 · All sites", status: "DONE", rowCount: 32, requestedBy: "Mihir Thakkar", createdAt: "2026-12-07T13:05:00Z",
  },
];

export function ExportHistory({ entries, onDownload }: { entries: ExportEntry[]; onDownload: (e: ExportEntry) => void }) {
  return (
    <Card>
      <CardHeader
        title="Exports"
        subtitle="Your recent exports. Files above 5,000 rows are built in the background and appear here when ready."
        icon={<History size={18} />}
      />
      <Table>
        <thead>
          <tr>
            <Th>Requested</Th>
            <Th>Report</Th>
            <Th>Format</Th>
            <Th>Filters</Th>
            <Th>Rows</Th>
            <Th>Requested by</Th>
            <Th>Status</Th>
            <Th className="text-right">File</Th>
          </tr>
        </thead>
        <tbody>
          {entries.map((e) => (
            <Tr key={e.id}>
              <Td className="text-muted">{fmtDateTime(e.createdAt)}</Td>
              <Td className="font-medium">{reportDef(e.reportType).title}</Td>
              <Td>
                <Badge tone={e.format === "XLSX" ? "green" : "red"}>{e.format}</Badge>
              </Td>
              <Td className="text-muted">{e.filtersLabel}</Td>
              <Td className="tabular-nums">{e.rowCount ? e.rowCount.toLocaleString("en-IN") : "–"}</Td>
              <Td>{e.requestedBy}</Td>
              <Td>
                <Badge tone={STATUS_TONE[e.status]} dot>{e.status}</Badge>
                {e.error && <span className="ml-2 text-[12px] text-danger">{e.error}</span>}
              </Td>
              <Td className="text-right">
                {e.status === "DONE" ? (
                  <Button variant="secondary" size="sm" onClick={() => onDownload(e)}>
                    <Download size={14} /> Download
                  </Button>
                ) : (
                  <span className="text-subtle">–</span>
                )}
              </Td>
            </Tr>
          ))}
        </tbody>
      </Table>
    </Card>
  );
}
