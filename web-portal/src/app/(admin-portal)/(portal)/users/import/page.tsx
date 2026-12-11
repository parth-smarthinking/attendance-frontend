"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { ArrowLeft, Check, CircleAlert, CircleCheck, CloudUpload, Download, FileSpreadsheet, Loader2, RefreshCw, Trash2, X } from "lucide-react";

import { PageHeader } from "@/components/shared/layout/PageHeader";
import { Badge, Button, Card, CardHeader, Checkbox, EmptyState, IconButton, KpiCard, LinkButton, Pagination, SearchInput, Table, Td, Th, Tr } from "@/components/shared/ui";
import {
  COLUMN_LABELS,
  IMPORT_COLUMNS,
  checkFromServer,
  downloadText,
  rowsFromCsv,
  rowsToCsv,
  toCsv,
  type ImportColumn,
  type ImportRow,
  type RowErrors,
} from "@/components/admin-portal/users/importCsv";
import { downloadFile, importUsers, validateUserImport } from "@/lib/admin-portal/api";
import { errorMessage } from "@/lib/api";
import { useAsync } from "@/lib/use-async";
import { cn } from "@/lib/cn";

type Step = "upload" | "preview" | "result";
type Result = { row: number; code: string; result: "Created" | "Updated" | "Error"; message: string };

const PREVIEW_ROWS = 20;
const RESULT_PAGE = 10;

const COL_WIDTH: Partial<Record<ImportColumn, string>> = {
  employee_code: "w-28",
  full_name: "w-40",
  phone: "w-36",
  email: "w-52",
  role: "w-28",
  department_code: "w-24",
  manager_employee_code: "w-28",
  designation: "w-36",
  date_of_joining: "w-32",
  site_codes: "w-28",
  shift_name: "w-28",
};

/** W9 — Bulk import users from CSV. */
export default function BulkImportPage() {
  const [step, setStep] = useState<Step>("upload");
  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [query, setQuery] = useState("");
  const [onlyErrors, setOnlyErrors] = useState(false);
  const [tip, setTip] = useState<{ text: string; x: number; y: number } | null>(null);
  const [results, setResults] = useState<Result[]>([]);
  const [resultPage, setResultPage] = useState(1);
  const fileRef = useRef<HTMLInputElement>(null);

  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  // Dry run on the server (POST /users/import/validate) a moment after the last edit.
  const csv = useMemo(() => rowsToCsv(rows), [rows]);
  const [checkedCsv, setCheckedCsv] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setCheckedCsv(csv), 600);
    return () => clearTimeout(t);
  }, [csv]);
  const check = useAsync(
    async () => {
      if (!rows.length) return null;
      const res = await validateUserImport(new Blob([checkedCsv], { type: "text/csv" }));
      return { csv: checkedCsv, ...checkFromServer(res, rows.length) };
    },
    [checkedCsv],
  );
  const checking = check.loading || checkedCsv !== csv || check.data?.csv !== csv;
  const noErrors = useMemo<RowErrors[]>(() => rows.map(() => ({})), [rows]);
  const { errors, outcome } = check.data && check.data.csv === csv ? check.data : { errors: noErrors, outcome: rows.map(() => "CREATE" as const) };
  const errorCells = errors.reduce((n, e) => n + Object.keys(e).length, 0);
  const errorRows = errors.filter((e) => Object.keys(e).length).length;
  const updateRows = outcome.filter((o, i) => o === "UPDATE" && !Object.keys(errors[i] ?? {}).length).length;

  const load = (name: string, text: string) => {
    const { rows: parsed, error } = rowsFromCsv(text);
    if (error) {
      setParseError(error);
      return;
    }
    setParseError(null);
    setFileName(name);
    setRows(parsed);
    setQuery("");
    setOnlyErrors(false);
    setStep("preview");
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setParseError("Please choose a .csv file.");
      return;
    }
    load(file.name, await file.text());
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    void onFile(e.dataTransfer.files[0]);
  };

  const preview = rows
    .slice(0, PREVIEW_ROWS)
    .map((r, i) => ({ r, i }))
    .filter(({ r, i }) => (!onlyErrors || Object.keys(errors[i]).length > 0) && (!query || IMPORT_COLUMNS.some((c) => r[c].toLowerCase().includes(query.toLowerCase()))));

  const editCell = (i: number, col: ImportColumn, value: string) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, [col]: value } : r)));
  const removeRow = (i: number) => setRows((rs) => rs.filter((_, j) => j !== i));

  /** POST /users/import: each valid row is saved; rows with errors are skipped and reported. */
  const runImport = async () => {
    setImporting(true);
    setImportError(null);
    try {
      const res = await importUsers(new Blob([csv], { type: "text/csv" }));
      setResults(
        res.results.map((r) => ({
          row: rows[r.row - 2]?._row ?? r.row,
          code: r.employee_code || "–",
          result: r.result,
          message: r.message ?? "",
        })),
      );
      setResultPage(1);
      setTip(null);
      setStep("result");
    } catch (e) {
      setImportError(errorMessage(e, "The import failed. Nothing was saved."));
    } finally {
      setImporting(false);
    }
  };

  const downloadTemplate = async () => {
    try {
      await downloadFile("/users/import/template", "users-import-template.csv");
    } catch (e) {
      setParseError(errorMessage(e, "Couldn't download the template."));
    }
  };

  const reset = () => {
    setRows([]);
    setFileName("");
    setResults([]);
    setStep("upload");
  };

  const counts = {
    created: results.filter((r) => r.result === "Created").length,
    updated: results.filter((r) => r.result === "Updated").length,
    errors: results.filter((r) => r.result === "Error").length,
  };

  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: "Users", href: "/users" }, { label: "Bulk import" }]}
        title={
          <span className="flex items-center gap-3">
            <Link
              href="/users"
              aria-label="Back to users"
              className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] border border-line-strong bg-white text-muted hover:text-ink"
            >
              <ArrowLeft size={18} />
            </Link>
            Bulk import users
          </span>
        }
        subtitle="Create or update many users at once from a CSV file"
      />

      <Stepper step={step} />

      {step === "upload" && (
        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <Card>
            <CardHeader icon={<CloudUpload size={18} />} title="Upload file" subtitle="CSV, one user per row, using the template columns" />
            <div className="p-5">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={onDrop}
                className={cn(
                  "flex w-full flex-col items-center justify-center rounded-[var(--radius-card)] border-2 border-dashed px-6 py-14 text-center transition-colors",
                  dragOver ? "border-primary bg-primary-soft" : "border-line-strong bg-porcelain hover:border-primary",
                )}
              >
                <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-primary">
                  <CloudUpload size={22} />
                </span>
                <span className="text-[15px] font-medium text-ink">
                  Drag &amp; drop your CSV here, or <span className="text-primary">choose a file</span>
                </span>
                <span className="mt-1 text-[13px] text-muted">Only .csv files. All rows are validated before anything is saved.</span>
              </button>
              <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={(e) => void onFile(e.target.files?.[0])} />
              {parseError && (
                <div className="mt-4 flex items-start gap-2 rounded-[var(--radius-control)] border border-danger/30 bg-danger-soft px-3 py-2.5 text-[13px] text-[#b3343e]">
                  <CircleAlert size={16} className="mt-0.5 shrink-0" />
                  {parseError}
                </div>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader icon={<Download size={18} />} title="Download template" subtitle="Start from the expected columns" />
            <div className="p-5">
              <ul className="space-y-1.5 text-[13px] text-muted">
                {IMPORT_COLUMNS.map((c) => (
                  <li key={c} className="flex items-center justify-between gap-2">
                    <code className="text-[12.5px] text-ink">{c}</code>
                    {["employee_code", "full_name", "phone"].includes(c) && <Badge tone="blue">Required</Badge>}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-[12.5px] leading-5 text-muted">
                Phone as <code>+91XXXXXXXXXX</code>. Email is required for ADMIN and MANAGER. Separate several site codes with <code>|</code>. Dates as YYYY-MM-DD.
              </p>
              <Button variant="secondary" className="mt-4 w-full" onClick={downloadTemplate}>
                <Download size={16} /> Download template
              </Button>
            </div>
          </Card>
        </div>
      )}

      {step === "preview" && (
        <>
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[18px] font-semibold text-ink">Import preview</h2>
            <span className="text-[13px] text-muted">
              <FileSpreadsheet size={14} className="mr-1 inline text-subtle" />
              {fileName} · {rows.length} rows{rows.length > PREVIEW_ROWS ? ` · showing first ${PREVIEW_ROWS}, all rows are validated` : ""}
            </span>
          </div>

          {checking && (
            <p className="mb-3 flex items-center gap-2 text-[13px] text-muted">
              <Loader2 size={14} className="animate-spin text-primary" /> Checking rows with the server…
            </p>
          )}
          {(check.error || importError) && !checking && (
            <div role="alert" className="mb-5 flex items-center gap-2.5 rounded-[var(--radius-card)] border border-danger/30 bg-danger-soft px-4 py-3 text-[13.5px] text-[#b3343e]">
              <CircleAlert size={18} />
              {importError ?? errorMessage(check.error)}
            </div>
          )}

          {errorCells > 0 ? (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-card)] border border-danger bg-white px-5 py-4">
              <div className="flex items-start gap-3">
                <CircleAlert size={20} className="mt-0.5 text-danger" />
                <div>
                  <p className="text-[15px] font-semibold text-ink">Fix errors to move forward</p>
                  <p className="text-[13px] text-muted">Hover over a red cell to see why. Edit the cell or remove the row. Rows still in error are skipped on import.</p>
                </div>
              </div>
              <p className="text-[15px] text-ink">
                <span className="mr-1.5 text-[22px] font-semibold text-danger">{errorCells}</span>
                {errorCells === 1 ? "error" : "errors"} in {errorRows} {errorRows === 1 ? "row" : "rows"}
              </p>
            </div>
          ) : (
            <div className="mb-5 flex items-center gap-3 rounded-[var(--radius-card)] border border-success/40 bg-success-soft px-5 py-4 text-[14px] text-[#0f7a58]">
              <CircleCheck size={20} />
              All {rows.length} rows are valid and ready to import.
            </div>
          )}

          {updateRows > 0 && (
            <div className="mb-5 flex items-start gap-3 rounded-[var(--radius-card)] border border-warning/50 bg-warning-soft px-5 py-4 text-[14px] text-ink">
              <RefreshCw size={18} className="mt-0.5 shrink-0 text-warning" />
              <p>
                <span className="font-semibold">
                  {updateRows} {updateRows === 1 ? "row matches an employee who already exists." : "rows match employees who already exist."}
                </span>{" "}
                <span className="text-muted">Importing will overwrite their details with the values in the file (rows marked “Update”). Remove those rows if you only meant to add new people.</span>
              </p>
            </div>
          )}

          <div className="mb-4 flex flex-wrap items-center gap-4">
            <SearchInput value={query} onChange={setQuery} placeholder="Search rows" className="w-72" />
            <Checkbox checked={onlyErrors} onChange={setOnlyErrors} label="Show only rows with errors" />
          </div>

          <Card>
            <Table>
              <thead>
                <tr>
                  <Th className="w-14">Row</Th>
                  <Th>Action</Th>
                  {IMPORT_COLUMNS.map((c) => (
                    <Th key={c}>{COLUMN_LABELS[c]}</Th>
                  ))}
                  <Th />
                </tr>
              </thead>
              <tbody>
                {preview.map(({ r, i }) => (
                  <Tr key={`${r._row}-${i}`}>
                    <Td className="px-3 text-muted">{r._row}</Td>
                    <Td className="px-2">
                      {outcome[i] === "UPDATE" ? (
                        <Badge tone="amber" dot>Update</Badge>
                      ) : (
                        <Badge tone="green" dot>New</Badge>
                      )}
                    </Td>
                    {IMPORT_COLUMNS.map((c) => {
                      const err = errors[i][c];
                      return (
                        <Td key={c} className="px-1.5 py-2">
                          <div
                            className={cn(
                              "relative flex h-9 items-center rounded-[var(--radius-control)] border bg-white",
                              COL_WIDTH[c],
                              err ? "border-danger text-[#b3343e]" : "border-line-strong",
                            )}
                            onMouseEnter={(e) => {
                              if (!err) return;
                              const b = e.currentTarget.getBoundingClientRect();
                              setTip({ text: err, x: b.left, y: b.bottom + 6 });
                            }}
                            onMouseLeave={() => setTip(null)}
                          >
                            {err && <CircleAlert size={14} className="ml-2 shrink-0 text-danger" />}
                            <input
                              value={r[c]}
                              onChange={(e) => editCell(i, c, e.target.value)}
                              placeholder={err ? "Required" : ""}
                              aria-invalid={!!err}
                              aria-label={`${COLUMN_LABELS[c]}, row ${r._row}`}
                              className="h-full w-full min-w-0 bg-transparent px-2 text-[13px] placeholder:text-danger/60 focus:outline-none"
                            />
                          </div>
                        </Td>
                      );
                    })}
                    <Td className="px-2">
                      <IconButton aria-label={`Remove row ${r._row}`} onClick={() => removeRow(i)} className="h-8 w-8 hover:text-danger">
                        <Trash2 size={16} />
                      </IconButton>
                    </Td>
                  </Tr>
                ))}
                {!preview.length && (
                  <tr>
                    <Td colSpan={IMPORT_COLUMNS.length + 3}>
                      <EmptyState icon={<CircleCheck size={28} />} title={rows.length ? "No rows match" : "No rows left"} text={rows.length ? "Clear the search or the error filter." : "Upload another file to continue."} />
                    </Td>
                  </tr>
                )}
              </tbody>
            </Table>
          </Card>

          <div className="sticky bottom-0 -mx-1 mt-6 flex items-center justify-between gap-3 border-t border-line bg-porcelain px-1 py-4">
            <Button variant="secondary" onClick={reset}>Cancel</Button>
            <div className="flex items-center gap-4">
              {errorRows > 0 && <span className="text-[13px] text-muted">{errorRows} {errorRows === 1 ? "row" : "rows"} with errors will be skipped</span>}
              <Button onClick={runImport} disabled={!rows.length || errorRows === rows.length || checking || !!check.error || importing}>
                {importing ? "Importing…" : `Import ${rows.length - errorRows} ${rows.length - errorRows === 1 ? "user" : "users"}`}
              </Button>
            </div>
          </div>
        </>
      )}

      {step === "result" && (
        <>
          <div className="mb-5 grid gap-4 sm:grid-cols-3">
            <KpiCard label="Created" value={counts.created} sub="New users" icon={<Check size={18} />} tone="green" />
            <KpiCard label="Updated" value={counts.updated} sub="Existing employee codes" icon={<RefreshCw size={18} />} tone="blue" />
            <KpiCard label="Errors" value={counts.errors} sub="Rows not imported" icon={<X size={18} />} tone="red" />
          </div>
          <Card>
            <CardHeader
              title="Import result"
              subtitle={`${fileName} · ${results.length} rows processed`}
              actions={
                counts.errors > 0 && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      downloadText(
                        "import-error-report.csv",
                        toCsv([["row", "employee_code", "error"], ...results.filter((r) => r.result === "Error").map((r) => [String(r.row), r.code, r.message])]),
                      )
                    }
                  >
                    <Download size={14} /> Download error report
                  </Button>
                )
              }
            />
            <Table>
              <thead>
                <tr>
                  <Th className="w-20">Row</Th>
                  <Th>Employee code</Th>
                  <Th>Result</Th>
                  <Th>Error message</Th>
                </tr>
              </thead>
              <tbody>
                {results.slice((resultPage - 1) * RESULT_PAGE, resultPage * RESULT_PAGE).map((r) => (
                  <Tr key={`${r.row}-${r.code}`}>
                    <Td className="text-muted">{r.row}</Td>
                    <Td className="font-medium">{r.code}</Td>
                    <Td>
                      <Badge tone={r.result === "Created" ? "green" : r.result === "Updated" ? "blue" : "red"} dot>{r.result}</Badge>
                    </Td>
                    <Td className="whitespace-normal text-[13px] text-muted">{r.message || "–"}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
            <Pagination page={resultPage} pageSize={RESULT_PAGE} total={results.length} onPage={setResultPage} />
          </Card>
          <div className="mt-6 flex gap-3">
            <LinkButton href="/users">Go to users</LinkButton>
            <Button variant="secondary" onClick={reset}>Import another file</Button>
          </div>
        </>
      )}

      {tip && (
        <div
          role="tooltip"
          className="pointer-events-none fixed z-50 max-w-[280px] rounded-[var(--radius-control)] bg-ink px-3 py-2 text-[12.5px] leading-5 text-white shadow-lg"
          style={{ left: tip.x, top: tip.y }}
        >
          {tip.text}
        </div>
      )}
    </>
  );
}

function Stepper({ step }: { step: Step }) {
  const items = [
    { key: "upload", label: "Upload file" },
    { key: "preview", label: "Import preview" },
  ];
  const current = step === "upload" ? 0 : step === "preview" ? 1 : 2;
  return (
    <div className="mb-6 flex items-center gap-4 border-b border-line pb-6">
      {items.map((it, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <div key={it.key} className="flex items-center gap-4">
            {i > 0 && <span className={cn("h-px w-16", done || active ? "bg-primary" : "bg-line-strong")} />}
            <span className="flex items-center gap-2.5">
              <span
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-full text-[13px] font-semibold",
                  done ? "border-2 border-primary text-primary" : active ? "bg-primary text-white" : "border border-line-strong text-muted",
                )}
              >
                {done ? <Check size={16} /> : i + 1}
              </span>
              <span className={cn("text-[15px] font-medium", active || done ? "text-ink" : "text-muted")}>{it.label}</span>
            </span>
          </div>
        );
      })}
    </div>
  );
}
