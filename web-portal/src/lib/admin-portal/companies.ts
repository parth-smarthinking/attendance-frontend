"use client";

/**
 * W23 Companies (Super Admin of the default company): list, create with a first Super Admin,
 * rename, deactivate / activate.
 *
 * DUMMY DATA for now. Companies are written in the wire format (CompanyDto) and go through the same
 * mapper the real call will use. To connect the backend, replace the bodies marked "backend:" with
 * the call next to them.
 */

import { fromCompany, type CompanyDto, type CreateCompanyRequest } from "@/lib/api";
import { TODAY, users } from "@/lib/mock-data";
import { addDays, istIso } from "@/lib/mock-utils";
import type { Company } from "@/lib/types";

/** A field the server rejected, so the form can show the message next to it. */
export class CompanyFieldError extends Error {
  constructor(
    readonly field: "code" | "name" | "employee_code" | "phone" | "email" | "full_name",
    message: string,
  ) {
    super(message);
  }
}

/** backend: (await adminApi.all<CompanyDto>("/companies")).map(fromCompany) */
export async function listCompanies(): Promise<Company[]> {
  await latency();
  return store.map(fromCompany);
}

/** backend: fromCompany(await adminApi.post<CompanyDto>("/companies", body)) */
export async function createCompany(body: CreateCompanyRequest): Promise<Company> {
  await latency(700);
  const code = body.code.trim().toUpperCase();
  const name = body.name.trim();
  const a = body.super_admin;
  if (store.some((c) => c.code === code)) throw new CompanyFieldError("code", `Code ${code} is already used by another company.`);
  if (store.some((c) => c.name.toLowerCase() === name.toLowerCase())) throw new CompanyFieldError("name", "Another company already has this name.");
  const people = [...users.map((u) => ({ code: u.employeeCode, phone: u.phone, email: u.email })), ...admins];
  if (people.some((p) => p.code.toUpperCase() === a.employee_code.trim().toUpperCase()))
    throw new CompanyFieldError("employee_code", "This employee code is already used (codes are unique across all companies).");
  if (people.some((p) => p.phone === a.phone.trim())) throw new CompanyFieldError("phone", "This phone number is already used (phones are unique across all companies).");
  if (people.some((p) => p.email?.toLowerCase() === a.email.trim().toLowerCase()))
    throw new CompanyFieldError("email", "This email is already used (emails are unique across all companies).");

  const company: CompanyDto = {
    id: `co-${Date.now().toString(36)}`,
    code,
    name,
    is_default: false,
    is_active: true,
    people_count: 1,
    created_at: new Date().toISOString(),
  };
  store.push(company);
  admins.push({ code: a.employee_code.trim(), phone: a.phone.trim(), email: a.email.trim() });
  return fromCompany(company);
}

/** backend: fromCompany(await adminApi.request<CompanyDto>(`/companies/${id}`, { method: "PATCH", body: { name } })) */
export async function renameCompany(id: string, name: string): Promise<Company> {
  await latency();
  const c = find(id);
  const n = name.trim();
  if (store.some((x) => x.id !== id && x.name.toLowerCase() === n.toLowerCase())) throw new CompanyFieldError("name", "Another company already has this name.");
  c.name = n;
  return fromCompany(c);
}

/** backend: fromCompany(await adminApi.request<CompanyDto>(`/companies/${id}`, { method: "PATCH", body: { is_active } })) */
export async function setCompanyActive(id: string, active: boolean): Promise<Company> {
  await latency();
  const c = find(id);
  if (c.is_default && !active) throw new Error("The default company can't be deactivated.");
  c.is_active = active;
  return fromCompany(c);
}

/* ------------------------------- dummy data ------------------------------- */

const latency = (ms = 350) => new Promise((res) => setTimeout(res, ms));

const find = (id: string) => {
  const c = store.find((x) => x.id === id);
  if (!c) throw new Error("This company doesn't exist.");
  return c;
};

/** First Super Admins of companies created in this session (for the uniqueness checks). */
const admins: { code: string; phone: string; email: string | null }[] = [
  { code: "WL0001", phone: "+919900011122", email: "admin@worktracklogistics.in" },
  { code: "KR0001", phone: "+919900033344", email: "admin@kavyaretail.in" },
];

const store: CompanyDto[] = [
  { id: "co-default", code: "WTK", name: "WorkTrack Industries", is_default: true, is_active: true, people_count: users.length, created_at: istIso(addDays(TODAY, -420), 10, 0) },
  { id: "co-wtl", code: "WTL", name: "WorkTrack Logistics", is_default: false, is_active: true, people_count: 18, created_at: istIso(addDays(TODAY, -64), 11, 20) },
  { id: "co-kvr", code: "KVR", name: "Kavya Retail", is_default: false, is_active: false, people_count: 7, created_at: istIso(addDays(TODAY, -31), 16, 5) },
];
