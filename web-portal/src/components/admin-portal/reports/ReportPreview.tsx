"use client";

import { FileSearch } from "lucide-react";

import { Badge, EmptyState, Pagination, Table, Td, Th, Tr } from "@/components/shared/ui";
import { STATUS_META } from "@/components/shared/ui/status";
import { cn } from "@/lib/cn";

import type { ReportResult } from "./report-defs";

const BY_LETTER = Object.fromEntries(Object.values(STATUS_META).map((m) => [m.letter, m]));
const BY_LABEL = Object.fromEntries(Object.values(STATUS_META).map((m) => [m.label, m]));

export function StatusLetter({ letter }: { letter: string }) {
  const m = BY_LETTER[letter];
  if (!m) return <span className="text-subtle">–</span>;
  return (
    <span
      title={m.label}
      className="inline-flex h-6 min-w-6 items-center justify-center rounded-[5px] px-1 text-[11px] font-semibold text-white"
      style={{ background: m.color }}
    >
      {letter}
    </span>
  );
}

export function StatusLegend() {
  return (
    <div className="flex flex-wrap items-center gap-3 text-[12px] text-muted">
      {Object.values(STATUS_META).map((m) => (
        <span key={m.letter} className="flex items-center gap-1.5">
          <StatusLetter letter={m.letter} />
          {m.label}
        </span>
      ))}
    </div>
  );
}

/** Paginated preview of a report result; renders muster letters and status labels as chips. */
export function ReportPreview({
  result,
  page,
  pageSize,
  onPage,
}: {
  result: ReportResult;
  page: number;
  pageSize: number;
  onPage: (p: number) => void;
}) {
  const letters = new Set(result.letterColumns ?? []);
  const compact = letters.size > 0;
  const pageRows = result.rows.slice((page - 1) * pageSize, page * pageSize);

  return (
    <>
      <Table>
        <thead>
          <tr>
            {result.columns.map((c, i) => (
              <Th key={c} className={cn(letters.has(i) && "px-1 text-center", compact && i < 3 && "px-3")}>
                {c}
              </Th>
            ))}
          </tr>
        </thead>
        <tbody>
          {pageRows.map((row, ri) => (
            <Tr key={`${page}-${ri}`}>
              {row.map((cell, ci) => (
                <Td
                  key={ci}
                  className={cn(
                    letters.has(ci) && "px-1 text-center",
                    compact && ci < 3 && "px-3",
                    ci === 1 && "font-medium",
                    typeof cell === "number" && "tabular-nums",
                  )}
                >
                  {letters.has(ci) ? (
                    <StatusLetter letter={String(cell)} />
                  ) : ci === result.statusColumn && BY_LABEL[String(cell)] ? (
                    <Badge tone={BY_LABEL[String(cell)].tone} dot>
                      {cell}
                    </Badge>
                  ) : cell === "–" ? (
                    <span className="text-subtle">–</span>
                  ) : (
                    cell
                  )}
                </Td>
              ))}
            </Tr>
          ))}
          {!pageRows.length && (
            <tr>
              <Td colSpan={result.columns.length}>
                <EmptyState icon={<FileSearch size={28} />} title="No rows for these filters" text="Widen the date range or clear a filter." />
              </Td>
            </tr>
          )}
        </tbody>
      </Table>
      <Pagination page={page} pageSize={pageSize} total={result.rows.length} onPage={onPage} />
    </>
  );
}
