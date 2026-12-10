"use client";

/**
 * W21 HRMS sync (Super Admin): upload the HR system's employee file, see what the sync did, and
 * the history of every run (uploads, API pushes from the HR system, the nightly inbox pickup).
 *
 * DUMMY DATA for now. Runs are written in the wire format (HrmsSyncRunDto) and go through the same
 * mapper the real call will use. To connect the backend, replace the bodies marked "backend:" with
 * the call next to them.
 */

import { IMPORT_COLUMNS, parseCsv, toCsv } from "@/components/admin-portal/users/importCsv";
import { fromHrmsSyncRun, type HrmsSyncRowDto, type HrmsSyncRunDto } from "@/lib/api";
import { TODAY, users } from "@/lib/mock-data";
import { addDays, hash01, istIso, plusMinutes } from "@/lib/mock-utils";
import type { HrmsRowResult, HrmsSyncRun, HrmsSyncSource } from "@/lib/types";

/** BRD 10.4 limits, checked in the browser before uploading (the server checks them again). */
export const HRMS_MAX_BYTES = 5 * 1024 * 1024;
export const HRMS_MAX_ROWS = 2000;

/** The bulk-import columns (W9) plus the two the sync uses to deactivate / reactivate people. */
export const HRMS_COLUMNS = [...IMPORT_COLUMNS, "status", "date_of_leaving"] as const;

type Actor = { id: string; name: string };

/** Newest first. backend: (await adminApi.all<HrmsSyncRunDto>("/hrms-sync/runs")).map(fromHrmsSyncRun) */
export async function listHrmsSyncRuns(): Promise<HrmsSyncRun[]> {
  await latency();
  return runs()
    .slice()
    .sort((a, b) => b.started_at.localeCompare(a.started_at))
    .map((r) => fromHrmsSyncRun({ ...r, rows: undefined }));
}

/** One run with its per-row results. backend: fromHrmsSyncRun(await adminApi.get<HrmsSyncRunDto>(`/hrms-sync/runs/${id}`)) */
export async function getHrmsSyncRun(id: string): Promise<HrmsSyncRun> {
  await latency();
  const r = runs().find((x) => x.id === id);
  if (!r) throw new Error("This sync run doesn't exist.");
  return fromHrmsSyncRun({ ...r, rows: rowsOf(r) });
}

/** CSV template. backend: await adminApi.request("/hrms-sync/template") as a Blob, then save it. */
export async function getHrmsTemplate(): Promise<string> {
  await latency(150);
  return toCsv([
    [...HRMS_COLUMNS],
    ["EMP0101", "Priya Patel", "+919812345678", "", "EMPLOYEE", "OPS", "EMP0003", "Supervisor", "2026-12-01", "HO|STR1", "General", "ACTIVE", ""],
    ["EMP0018", "Arjun Mehta", "+919825123456", "", "EMPLOYEE", "OPS", "EMP0003", "Technician", "2024-03-11", "HO", "General", "INACTIVE", "2026-11-30"],
  ]);
}

/**
 * Checks the limits and header, then runs the sync.
 * backend: fromHrmsSyncRun(await adminApi.post<HrmsSyncRunDto>("/hrms-sync/runs", formData{ file }))
 */
export async function uploadHrmsSyncFile(file: File, by: Actor): Promise<HrmsSyncRun> {
  if (file.size > HRMS_MAX_BYTES) throw new Error("The file is larger than 5 MB. Split it into smaller files.");
  const [header, ...body] = parseCsv((await file.text()).replace(/^﻿/, "")).filter((r) => r.some((c) => c.trim()));
  if (!header) throw new Error("The file is empty.");
  const idx = header.map((h) => h.trim().toLowerCase());
  const missing = HRMS_COLUMNS.filter((c) => !idx.includes(c));
  if (missing.length) throw new Error(`Missing column(s): ${missing.join(", ")}. Download the template to see the expected format.`);
  if (!body.length) throw new Error("The file has a header but no rows.");
  if (body.length > HRMS_MAX_ROWS) throw new Error(`The file has ${body.length.toLocaleString("en-IN")} rows. The limit is 2,000 rows per file.`);

  await latency(1100);
  const cell = (cells: string[], c: (typeof HRMS_COLUMNS)[number]) => (cells[idx.indexOf(c)] ?? "").trim();
  const rows = body.map((cells, i) => syncRow(i + 2, (c) => cell(cells, c)));
  const startedAt = new Date().toISOString();
  const run: HrmsSyncRunDto = {
    id: `hs-${Date.now().toString(36)}`,
    source: "UPLOAD",
    file_name: file.name,
    status: "COMPLETED",
    started_at: startedAt,
    finished_at: plusMinutes(startedAt, 0.05),
    started_by: { id: by.id, full_name: by.name },
    counts: countsOf(rows),
    error: null,
  };
  uploaded.push(run);
  uploadedRows.set(run.id, rows);
  return fromHrmsSyncRun({ ...run, rows });
}

/* ------------------------------- dummy data ------------------------------- */

const latency = (ms = 350) => new Promise((res) => setTimeout(res, ms));

const uploaded: HrmsSyncRunDto[] = [];
const uploadedRows = new Map<string, HrmsSyncRowDto[]>();
let seeded: HrmsSyncRunDto[] | null = null;

const runs = () => {
  seeded ??= seedRuns();
  return [...seeded, ...uploaded];
};

const byCode = new Map(users.map((u) => [u.employeeCode.toUpperCase(), u]));

/** What the server would do with one line of the file. */
function syncRow(row: number, get: (c: (typeof HRMS_COLUMNS)[number]) => string): HrmsSyncRowDto {
  const code = get("employee_code").toUpperCase();
  const err = (message: string): HrmsSyncRowDto => ({ row, employee_code: code, result: "ERROR", message });
  if (!code) return err("employee_code is required.");
  if (!get("full_name")) return err("full_name is required.");
  if (!/^\+91\d{10}$/.test(get("phone"))) return err("phone must look like +91XXXXXXXXXX.");
  const status = get("status").toUpperCase();
  if (status !== "ACTIVE" && status !== "INACTIVE") return err("status must be ACTIVE or INACTIVE.");
  for (const c of ["date_of_joining", "date_of_leaving"] as const) {
    if (get(c) && !/^\d{4}-\d{2}-\d{2}$/.test(get(c))) return err(`${c} must be a date as YYYY-MM-DD.`);
  }
  if (status === "INACTIVE" && !get("date_of_leaving")) return err("date_of_leaving is required when status is INACTIVE.");
  const role = get("role").toUpperCase();
  if (role === "ADMIN" || role === "SUPER_ADMIN") return err("The sync never creates or changes Admin accounts. Manage them on the Users screen.");

  const user = byCode.get(code);
  const ok = (result: HrmsRowResult, message: string | null = null): HrmsSyncRowDto => ({ row, employee_code: code, result, message });
  if (!user) return status === "INACTIVE" ? ok("UNCHANGED", "Not in the system and marked INACTIVE, so it was skipped.") : ok("CREATED");
  if (user.role === "ADMIN" || user.role === "SUPER_ADMIN") return ok("UNCHANGED", "Admin account, never changed by the sync.");
  if (status === "INACTIVE") return user.status === "ACTIVE" ? ok("DEACTIVATED", `Left on ${get("date_of_leaving")}. Signed out of all devices.`) : ok("UNCHANGED");
  if (user.status === "INACTIVE") return ok("REACTIVATED");
  const changed = ["full_name", "phone", "designation"].filter((c) => {
    const v = get(c as (typeof HRMS_COLUMNS)[number]);
    return v && v !== (c === "full_name" ? user.fullName : c === "phone" ? user.phone : user.designation);
  });
  return changed.length ? ok("UPDATED", `Changed: ${changed.join(", ")}.`) : ok("UNCHANGED");
}

function countsOf(rows: HrmsSyncRowDto[]): HrmsSyncRunDto["counts"] {
  const n = (r: HrmsRowResult) => rows.filter((x) => x.result === r).length;
  return {
    total_rows: rows.length,
    created: n("CREATED"),
    updated: n("UPDATED"),
    deactivated: n("DEACTIVATED"),
    reactivated: n("REACTIVATED"),
    unchanged: n("UNCHANGED"),
    errors: n("ERROR"),
  };
}

const UPLOADERS = [
  { id: "u1", full_name: "Neha Kulkarni" },
  { id: "u2", full_name: "Rohit Deshmukh" },
];

const ERROR_MESSAGES = [
  "phone must look like +91XXXXXXXXXX.",
  "department_code HRX doesn't exist.",
  "manager_employee_code EMP0999 doesn't exist.",
  "date_of_leaving is required when status is INACTIVE.",
  "site_codes WH9 doesn't exist.",
];

/** Two weeks of history: the nightly 01:30 inbox pickup, a few HR pushes and uploads, one failed file. */
function seedRuns(): HrmsSyncRunDto[] {
  const list: HrmsSyncRunDto[] = [];
  for (let d = 13; d >= 0; d--) {
    const date = addDays(TODAY, -d);
    const tag = `${date}`;
    list.push(seedRun(`hs-${tag}-n`, "INBOX", `employees_${date.replace(/-/g, "")}.csv`, istIso(date, 1, 30), null, d === 9));
    if (hash01(`${tag}api`) < 0.35) {
      list.push(seedRun(`hs-${tag}-a`, "API", `hrms_push_${date.replace(/-/g, "")}.csv`, istIso(date, 11, Math.floor(hash01(`${tag}m`) * 59)), null, false));
    }
    if (hash01(`${tag}up`) < 0.25) {
      const by = UPLOADERS[hash01(`${tag}by`) < 0.5 ? 0 : 1];
      list.push(seedRun(`hs-${tag}-u`, "UPLOAD", `new_joiners_${date.slice(5)}.csv`, istIso(date, 15, Math.floor(hash01(`${tag}h`) * 59)), by, false));
    }
  }
  return list;
}

function seedRun(id: string, source: HrmsSyncSource, fileName: string, startedAt: string, by: { id: string; full_name: string } | null, failed: boolean): HrmsSyncRunDto {
  const h = (k: string) => hash01(`${id}${k}`);
  const base = {
    id,
    source,
    file_name: fileName,
    started_at: startedAt,
    finished_at: plusMinutes(startedAt, failed ? 0.02 : 0.2 + h("t")),
    started_by: by,
  };
  if (failed) {
    return {
      ...base,
      status: "FAILED",
      counts: { total_rows: 0, created: 0, updated: 0, deactivated: 0, reactivated: 0, unchanged: 0, errors: 0 },
      error: "Missing column(s): status, date_of_leaving. The file was not processed.",
    };
  }
  const created = Math.floor(h("c") * (source === "UPLOAD" ? 12 : 4));
  const updated = Math.floor(h("u") * 9);
  const deactivated = Math.floor(h("d") * 3);
  const reactivated = h("r") < 0.2 ? 1 : 0;
  const errors = h("e") < 0.45 ? 1 + Math.floor(h("e2") * 4) : 0;
  const unchanged = source === "UPLOAD" ? Math.floor(h("n") * 5) : 60 + Math.floor(h("n") * 40);
  return {
    ...base,
    status: "COMPLETED",
    counts: { total_rows: created + updated + deactivated + reactivated + unchanged + errors, created, updated, deactivated, reactivated, unchanged, errors },
    error: null,
  };
}

/** Per-row results of a run. Seeded runs build theirs from the counts, in a stable order. */
function rowsOf(r: HrmsSyncRunDto): HrmsSyncRowDto[] {
  const saved = uploadedRows.get(r.id);
  if (saved) return saved;
  const c = r.counts;
  const results: HrmsRowResult[] = [
    ...Array<HrmsRowResult>(c.created).fill("CREATED"),
    ...Array<HrmsRowResult>(c.updated).fill("UPDATED"),
    ...Array<HrmsRowResult>(c.deactivated).fill("DEACTIVATED"),
    ...Array<HrmsRowResult>(c.reactivated).fill("REACTIVATED"),
    ...Array<HrmsRowResult>(c.unchanged).fill("UNCHANGED"),
    ...Array<HrmsRowResult>(c.errors).fill("ERROR"),
  ]
    .map((result, i) => ({ result, key: hash01(`${r.id}#${i}`) }))
    .sort((a, b) => a.key - b.key)
    .map((x) => x.result);
  return results.map((result, i) => {
    const k = `${r.id}${i}`;
    const code =
      result === "CREATED" ? `EMP${String(200 + Math.floor(hash01(k) * 700)).padStart(4, "0")}` : users[4 + Math.floor(hash01(k) * (users.length - 4))].employeeCode;
    const message =
      result === "ERROR"
        ? ERROR_MESSAGES[Math.floor(hash01(`${k}e`) * ERROR_MESSAGES.length)]
        : result === "UPDATED"
          ? `Changed: ${hash01(`${k}f`) < 0.5 ? "designation" : "phone"}.`
          : result === "DEACTIVATED"
            ? `Left on ${addDays(r.started_at.slice(0, 10), -1)}. Signed out of all devices.`
            : null;
    return { row: i + 2, employee_code: code, result, message };
  });
}
