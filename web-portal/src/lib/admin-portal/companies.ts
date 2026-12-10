"use client";

/**
 * W23 Companies (Super Admins of the default company): list, create with a first Super Admin,
 * rename, deactivate / activate. GET / POST /companies, PATCH /companies/:id.
 */

import { fromCompany, isApiError, type CompanyDto, type CreateCompanyRequest, type CreateCompanyResponse } from "@/lib/api";
import type { Company } from "@/lib/types";

import { adminApi as api } from "./session";

type CompanyField = "code" | "name" | "employee_code" | "phone" | "email" | "full_name";

/** A field the server rejected, so the form can show the message next to it. */
export class CompanyFieldError extends Error {
  readonly field: CompanyField;
  constructor(field: CompanyField, message: string) {
    super(message);
    this.field = field;
  }
}

export const listCompanies = async (): Promise<Company[]> => (await api.get<CompanyDto[]>("/companies")).map(fromCompany);

export async function createCompany(body: CreateCompanyRequest): Promise<Company> {
  try {
    return fromCompany(await api.post<CreateCompanyResponse>("/companies", body));
  } catch (e) {
    throw toFieldError(e);
  }
}

export async function renameCompany(id: string, name: string): Promise<Company> {
  try {
    return fromCompany(await api.patch<CompanyDto>(`/companies/${id}`, { name: name.trim() }));
  } catch (e) {
    throw toFieldError(e);
  }
}

/** The default company can't be deactivated (the server answers CONFLICT). */
export const setCompanyActive = async (id: string, active: boolean): Promise<Company> =>
  fromCompany(await api.patch<CompanyDto>(`/companies/${id}`, { is_active: active }));

const FIELDS: CompanyField[] = ["employee_code", "full_name", "phone", "email", "code", "name"];

/**
 * CONFLICT names the clashing field in details.field (employee_code, phone, email); a taken company
 * code comes without one. VALIDATION_ERROR lists fields in details.fields (strings such as
 * "super_admin.phone", or { field, message }). Anything else is passed on unchanged.
 */
function toFieldError(e: unknown): unknown {
  if (!isApiError(e)) return e;
  const pick = (raw: unknown): CompanyField | undefined => {
    const name = String(raw ?? "").split(".").pop();
    return FIELDS.find((f) => f === name);
  };
  if (e.code === "CONFLICT") {
    const field = pick(e.details.field) ?? (/code/i.test(e.message) ? "code" : undefined);
    return field ? new CompanyFieldError(field, e.message) : e;
  }
  if (e.code === "VALIDATION_ERROR") {
    const first = (e.details.fields as unknown[] | undefined)?.[0];
    const obj = typeof first === "object" && first !== null ? (first as { field?: string; message?: string }) : null;
    const field = pick(obj ? obj.field : first);
    if (field) return new CompanyFieldError(field, obj?.message ?? e.message);
  }
  return e;
}
