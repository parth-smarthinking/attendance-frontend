"use client";

import { Download, History } from "lucide-react";

import { Badge, Button, Card, CardHeader, Table, Td, Th, Tr, type Tone } from "@/components/shared/ui";
import { fmtDateTime } from "@/lib/format";
import { reportDef, type ReportFilters, type ReportType } from "./report-defs";

export type ExportStatus = "QUEUED" | "PROCESSING" | "DONE" | "FAILED";

/** One export requested on this page (the API has no list of past exports). */
export interface ExportEntry {
  id: string;
  reportType: ReportType;
  format: "XLSX" | "PDF";
  filters: ReportFilters;
  filtersLabel: string;
  status: ExportStatus;
  rowCount: number | null;
  requestedBy: string;
  createdAt: string;
  error?: string | null;
  /** Signed link once a background export is DONE. */
  downloadUrl?: string | null;
}

const STATUS_TONE: Record<ExportStatus, Tone> = { QUEUED: "grey", PROCESSING: "blue", DONE: "green", FAILED: "red" };

export function ExportHistory({ entries, onDownload }: { entries: ExportEntry[]; onDownload: (e: ExportEntry) => void }) {
  return (
    <Card>
      <CardHeader
        title="Exports"
        subtitle="Exports from this visit. Files above 5,000 rows are built in the background and appear here when ready."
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
          {!entries.length && (
            <tr>
              <Td colSpan={8} className="py-8 text-center text-muted">No exports yet. Use Export XLSX or Export PDF above.</Td>
            </tr>
          )}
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
                {e.status === "DONE" && e.downloadUrl ? (
                  <Button variant="secondary" size="sm" onClick={() => onDownload(e)}>
                    <Download size={14} /> Download
                  </Button>
                ) : e.status === "DONE" ? (
                  <span className="text-[12.5px] text-muted">Saved to your device</span>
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
