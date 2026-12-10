/**
 * Company payloads (Phase 3, BRD 10.4 W23, ORG-01 multi-company). Only Super Admins of the default
 * company manage companies (anyone else gets FORBIDDEN). Every person and setup record belongs to
 * one company; settings are shared.
 */

import type { Id, IsoDateTime } from "./common";

/* ---------- GET /companies | GET /companies/current ---------- */

export interface CompanyDto {
  id: Id;
  /** 2-20 letters, digits, - or _, stored in capitals. Unique. */
  code: string;
  name: string;
  /** The company that existed before multi-company; it can't be deactivated. */
  is_default: boolean;
  is_active: boolean;
  /** Users in the company (active and inactive). Only in GET /companies (1 in the POST response). */
  people?: number;
  created_at: IsoDateTime;
}

/* ---------- POST /companies ---------- */

/**
 * Creates the company and its first Super Admin, who then sets up its sites, shifts, departments
 * and people. A taken code answers CONFLICT; a taken employee_code, phone or email answers CONFLICT
 * with details.field (they are unique across all companies).
 */
export interface CreateCompanyRequest {
  code: string;
  name: string;
  super_admin: {
    /** 1-30 letters, digits, - or _ */
    employee_code: string;
    full_name: string;
    /** +91XXXXXXXXXX */
    phone: string;
    email: string;
  };
}
/** The company (people 1) plus the created Super Admin (a UserDetail). */
export type CreateCompanyResponse = CompanyDto & { super_admin: unknown };

/* ---------- PATCH /companies/:id ---------- */

/** Rename and / or activate / deactivate. The default company can't be deactivated (CONFLICT). */
export interface UpdateCompanyRequest {
  name?: string;
  is_active?: boolean;
}
/** Without `people`. */
export type UpdateCompanyResponse = CompanyDto;
