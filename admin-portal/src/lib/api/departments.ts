/** Department payloads (BRD 7.5). Used by the department filters and the user form. */

import type { Id, ListQuery } from "./common";

/* ---------- GET /departments ---------- */

export interface DepartmentListQuery extends ListQuery {
  is_active?: boolean;
}

export interface DepartmentDto {
  id: Id;
  name: string;
  code: string;
  is_active: boolean;
}

/* ---------- POST /departments, PATCH /departments/:id ---------- */

export interface CreateDepartmentRequest {
  name: string;
  code: string;
}
export type UpdateDepartmentRequest = Partial<CreateDepartmentRequest> & { is_active?: boolean };
export type DepartmentResponse = DepartmentDto;
