/**
 * Company payloads (Phase 3, BRD 10.4 W23, ORG-01 multi-company). Only the Super Admin of the
 * default company manages companies. The backend lists these endpoints but its request schemas are
 * empty so far: the shapes below are a proposal for the backend team to confirm.
 */

import type { Id, IsoDateTime } from "./common";

/* ---------- GET /companies | GET /companies/current ---------- */

export interface CompanyDto {
  id: Id;
  /** Short code, e.g. WTK. Unique. */
  code: string;
  name: string;
  /** The company that existed before multi-company; it can't be deactivated. */
  is_default: boolean;
  is_active: boolean;
  /** Users in the company (active and inactive). */
  people_count: number;
  created_at: IsoDateTime;
}

/* ---------- POST /companies ---------- */

/**
 * Creates the company and its first Super Admin, who then sets up its sites, shifts, departments
 * and people. Code and name must be unique; employee_code, phone and email are unique across all
 * companies (CONFLICT names the field otherwise).
 */
export interface CreateCompanyRequest {
  code: string;
  name: string;
  super_admin: {
    employee_code: string;
    full_name: string;
    /** +91XXXXXXXXXX */
    phone: string;
    email: string;
  };
}
export type CreateCompanyResponse = CompanyDto;

/* ---------- PATCH /companies/:id ---------- */

/** Rename and / or activate / deactivate. The default company can't be deactivated. */
export interface UpdateCompanyRequest {
  name?: string;
  is_active?: boolean;
}
export type UpdateCompanyResponse = CompanyDto;
