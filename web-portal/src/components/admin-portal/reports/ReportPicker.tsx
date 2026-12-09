"use client";

import { Download, FileDown } from "lucide-react";

import { Card, CardHeader } from "@/components/shared/ui";
import { cn } from "@/lib/cn";

import { REPORTS, type ReportType } from "./report-defs";

/** "One-click report exports" list that doubles as the report picker. */
export function ReportPicker({
  value,
  onSelect,
  onQuickExport,
}: {
  value: ReportType;
  onSelect: (t: ReportType) => void;
  onQuickExport: (t: ReportType) => void;
}) {
  return (
    <Card>
      <CardHeader title="One-click report exports" subtitle="Pick a report to preview, or export it with default filters" icon={<FileDown size={18} />} />
      <ul className="divide-y divide-line">
        {REPORTS.map((r) => {
          const Icon = r.icon;
          const active = r.type === value;
          return (
            <li key={r.type} className={cn("flex items-center gap-3 px-4 py-3 transition-colors", active ? "bg-primary-soft/60" : "hover:bg-[#f9fbfe]")}>
              <button type="button" onClick={() => onSelect(r.type)} className="flex min-w-0 flex-1 items-start gap-3 text-left" aria-pressed={active}>
                <span
                  className={cn(
                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
                    active ? "bg-primary text-white" : "bg-primary-soft text-primary",
                  )}
                >
                  <Icon size={18} />
                </span>
                <span className="min-w-0">
                  <span className={cn("block text-[14px] font-semibold", active ? "text-primary" : "text-ink")}>{r.title}</span>
                  <span className="block text-[12.5px] leading-snug text-muted">{r.description}</span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => onQuickExport(r.type)}
                aria-label={`Export ${r.title} (XLSX)`}
                title="Export with default filters"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-control)] text-primary hover:bg-white"
              >
                <Download size={18} />
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
