/** W9 bulk import: CSV template, parsing and row validation (all in the browser, against mock data). */
import { departments, shifts, sites, users } from "@/lib/mock-data";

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

/** Validates every row; also says whether a valid row creates or updates a user. */
export function validateRows(rows: ImportRow[]): { errors: RowErrors[]; outcome: RowOutcome[] } {
  const codeCount = new Map<string, number>();
  const phoneCount = new Map<string, number>();
  rows.forEach((r) => {
    const c = r.employee_code.toUpperCase();
    if (c) codeCount.set(c, (codeCount.get(c) ?? 0) + 1);
    if (r.phone) phoneCount.set(r.phone, (phoneCount.get(r.phone) ?? 0) + 1);
  });
  const fileCodes = new Set(codeCount.keys());

  const outcome: RowOutcome[] = [];
  const errors = rows.map((r) => {
    const e: RowErrors = {};
    const code = r.employee_code.toUpperCase();
    const existing = users.find((u) => u.employeeCode.toUpperCase() === code);
    outcome.push(existing ? "UPDATE" : "CREATE");

    if (!code) e.employee_code = "Employee code is required.";
    else if ((codeCount.get(code) ?? 0) > 1) e.employee_code = "This employee code appears more than once in the file.";
    else if (existing && existing.phone !== r.phone)
      e.employee_code = `Employee code already exists for ${existing.fullName} with a different phone. Use the same phone to update, or a new code.`;

    if (!r.full_name) e.full_name = "Full name is required.";

    if (!r.phone) e.phone = "Phone is required.";
    else if (!/^\+91[6-9]\d{9}$/.test(r.phone)) e.phone = "Phone must be in the format +91XXXXXXXXXX (10 digits after +91).";
    else if ((phoneCount.get(r.phone) ?? 0) > 1) e.phone = "This phone appears more than once in the file.";
    else {
      const owner = users.find((u) => u.phone === r.phone);
      if (owner && owner.employeeCode.toUpperCase() !== code) e.phone = `Phone already registered to ${owner.fullName} (${owner.employeeCode}).`;
    }

    const role = r.role.toUpperCase();
    if (!role) e.role = "Role is required.";
    else if (!ROLES.includes(role)) e.role = `Unknown role "${r.role}". Use EMPLOYEE, MANAGER or ADMIN.`;

    if ((role === "ADMIN" || role === "MANAGER") && !r.email) e.email = "Email is required for ADMIN and MANAGER roles.";
    else if (r.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email)) e.email = "Email is not valid.";

    if (r.department_code && !departments.some((d) => d.code.toUpperCase() === r.department_code.toUpperCase()))
      e.department_code = `Unknown department code "${r.department_code}". Valid: ${departments.map((d) => d.code).join(", ")}.`;

    if (r.manager_employee_code) {
      const m = r.manager_employee_code.toUpperCase();
      if (!users.some((u) => u.employeeCode.toUpperCase() === m) && !fileCodes.has(m))
        e.manager_employee_code = `Manager "${r.manager_employee_code}" not found.`;
    }

    if (r.date_of_joining && (!/^\d{4}-\d{2}-\d{2}$/.test(r.date_of_joining) || Number.isNaN(Date.parse(r.date_of_joining))))
      e.date_of_joining = "Use the date format YYYY-MM-DD.";

    const siteCodes = r.site_codes.split(/[|;]/).map((s) => s.trim()).filter(Boolean);
    if (!siteCodes.length) e.site_codes = "At least one site code is required (separate several with |).";
    else {
      const unknown = siteCodes.filter((c) => !sites.some((s) => s.code.toUpperCase() === c.toUpperCase()));
      if (unknown.length) e.site_codes = `Unknown site code(s): ${unknown.join(", ")}. Valid: ${sites.map((s) => s.code).join(", ")}.`;
    }

    if (!r.shift_name) e.shift_name = "Shift is required.";
    else {
      const s = shifts.find((x) => x.name.toLowerCase() === r.shift_name.toLowerCase());
      if (!s) e.shift_name = `Unknown shift "${r.shift_name}". Valid: ${shifts.filter((x) => x.isActive).map((x) => x.name).join(", ")}.`;
      else if (!s.isActive) e.shift_name = `Shift "${s.name}" is inactive.`;
    }
    return e;
  });
  return { errors, outcome };
}

/** ~12 built-in rows for the demo, some with errors. */
export function sampleCsv() {
  const existing = users[6];
  return toCsv([
    [...IMPORT_COLUMNS],
    ["EMP0101", "Aditi Rana", "+919900112201", "", "EMPLOYEE", "OPS", "EMP0003", "Technician", "2026-11-18", "PLT1", "Morning"],
    ["EMP0102", "Sameer Kulkarni", "+919900112202", "sameer.k@worktrack.in", "MANAGER", "WH", "", "Warehouse Manager", "2026-11-20", "WH1", "General"],
    ["EMP0103", "Leena Dsouza", "+91990011220", "", "EMPLOYEE", "SAL", "EMP0004", "Store Associate", "2026-11-21", "STR1", "General"],
    [existing.employeeCode, existing.fullName, existing.phone, existing.email ?? "", "EMPLOYEE", "HR", "EMP0003", "Senior Executive", existing.dateOfJoining, "HO|STR1", "General"],
    ["EMP0105", "Farhan Qureshi", "+919900112205", "", "MANAGER", "FIN", "", "Finance Manager", "2026-12-01", "HO", "General"],
    ["EMP0106", "Komal Jain", "+919900112206", "", "EMPLOYEE", "MKT", "EMP0003", "Executive", "2026-12-01", "HO", "General"],
    ["EMP0107", "Vikram Sethi", "+919900112207", "", "EMPLOYEE", "OPS", "EMP0003", "Associate", "2026-12-02", "PLT1|PLT9", "Night"],
    ["EMP0108", "Rhea Menon", users[10].phone, "", "EMPLOYEE", "ENG", "", "Analyst", "2026-12-02", "HO", "General"],
    ["EMP0109", "", "+919900112209", "", "EMPLOYEE", "OPS", "EMP0003", "Technician", "2026-12-03", "PLT1", "Afternoon"],
    ["EMP0110", "Nikhil Bose", "+919900112210", "nikhil.bose@worktrack.in", "ADMIN", "HR", "", "HR Executive", "03/12/2026", "HO", "General"],
    ["EMP0111", "Sana Shaikh", "+919900112211", "", "EMPLOYEE", "WH", "EMP0102", "Associate", "2026-12-04", "WH1", "General"],
    ["EMP0112", "Aditi Rao", "+919900112212", "", "EMPLOYEE", "OPS", "EMP0003", "Technician", "2026-12-04", "PLT1", "Evening"],
  ]);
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
