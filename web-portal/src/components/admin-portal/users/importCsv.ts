/** W9 bulk import: CSV template, parsing and row validation (all in the browser, against mock data). */
import type { UserImportValidateResponse } from "@/lib/api";

export const IMPORT_COLUMNS = [
  "employee_code",
  "full_name",
  "phone",
  "email",
  "role",
  "department_code",
  "manager_employee_code",
  "designation",
  "date_of_joining",
  "site_codes",
  "shift_name",
] as const;

export type ImportColumn = (typeof IMPORT_COLUMNS)[number];
export type ImportRow = Record<ImportColumn, string> & { _row: number };
export type RowErrors = Partial<Record<ImportColumn, string>>;

export const COLUMN_LABELS: Record<ImportColumn, string> = {
  employee_code: "Employee code",
  full_name: "Full name",
  phone: "Phone",
  email: "Email",
  role: "Role",
  department_code: "Department",
  manager_employee_code: "Manager code",
  designation: "Designation",
  date_of_joining: "Date of joining",
  site_codes: "Site codes",
  shift_name: "Shift",
};

const ROLES = ["EMPLOYEE", "MANAGER", "ADMIN"];

function csvCell(v: string) {
  return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

export function toCsv(rows: string[][]) {
  return rows.map((r) => r.map(csvCell).join(",")).join("\n");
}

export function templateCsv() {
  return toCsv([
    [...IMPORT_COLUMNS],
    ["EMP0101", "Priya Patel", "+919812345678", "", "EMPLOYEE", "OPS", "EMP0003", "Supervisor", "2026-12-01", "HO|STR1", "General"],
  ]);
}

/** Small RFC-4180-ish parser: quoted cells, escaped quotes, CRLF. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim()));
}

/** Map parsed CSV to rows. Returns an error message when the header is unusable. */
export function rowsFromCsv(text: string): { rows: ImportRow[]; error?: string } {
  const [header, ...body] = parseCsv(text.replace(/^﻿/, ""));
  if (!header) return { rows: [], error: "The file is empty." };
  const idx = header.map((h) => h.trim().toLowerCase());
  const missing = IMPORT_COLUMNS.filter((c) => !idx.includes(c));
  if (missing.length) return { rows: [], error: `Missing column(s): ${missing.join(", ")}. Download the template to see the expected format.` };
  if (!body.length) return { rows: [], error: "The file has a header but no rows." };
  return {
    rows: body.map((cells, i) => {
      const r = { _row: i + 2 } as ImportRow;
      IMPORT_COLUMNS.forEach((c) => (r[c] = (cells[idx.indexOf(c)] ?? "").trim()));
      return r;
    }),
  };
}

export type RowOutcome = "CREATE" | "UPDATE";

/** The CSV the server receives: header + the rows as they are now (after edits and removals). */
export function rowsToCsv(rows: ImportRow[]) {
  return toCsv([[...IMPORT_COLUMNS], ...rows.map((r) => IMPORT_COLUMNS.map((c) => r[c]))]) + "\n";
}

/** Server field names that aren't CSV columns, mapped to the column the user should fix. */
const FIELD_COLUMN: Record<string, ImportColumn> = {
  site_ids: "site_codes",
  primary_site_id: "site_codes",
  shift_id: "shift_name",
  shift_effective_from: "date_of_joining",
  department_id: "department_code",
  manager_id: "manager_employee_code",
};

/**
 * Per-row cell errors and create / update outcome from POST /users/import/validate.
 * The server counts spreadsheet rows (header = 1), so data row i is row i + 2.
 */
export function checkFromServer(res: UserImportValidateResponse, count: number): { errors: RowErrors[]; outcome: RowOutcome[] } {
  const errors: RowErrors[] = Array.from({ length: count }, () => ({}));
  const outcome: RowOutcome[] = Array.from({ length: count }, () => "CREATE");
  for (const e of res.errors) {
    const i = e.row - 2;
    if (!errors[i]) continue;
    const col = (IMPORT_COLUMNS as readonly string[]).includes(e.field) ? (e.field as ImportColumn) : (FIELD_COLUMN[e.field] ?? "employee_code");
    errors[i][col] = errors[i][col] ? `${errors[i][col]} ${e.message}` : e.message;
  }
  for (const r of res.results) {
    if ((r.result === "Updated" || r.existing) && outcome[r.row - 2]) outcome[r.row - 2] = "UPDATE";
  }
  return { errors, outcome };
}

export function downloadText(filename: string, text: string) {
  const blob = new Blob([text], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
