/** Holiday payloads (BRD 7.5). Used by W15 Holidays (calendar, list and form). */

import type { Id, IsoDate, IsoDateTime, ListQuery, SiteRef } from "./common";

/* ---------- GET /holidays?year=2026 ---------- */

export interface HolidayListQuery extends ListQuery {
  year?: number;
  /** Assumed filter: company-wide plus this site's holidays. */
  site_id?: Id;
}

export interface HolidayDto {
  id: Id;
  holiday_date: IsoDate;
  name: string;
  /** null = all sites */
  site: SiteRef | null;
  is_optional: boolean;
  created_at: IsoDateTime;
}

/* ---------- POST /holidays ---------- */

export interface CreateHolidayRequest {
  holiday_date: IsoDate;
  name: string;
  /** null = all sites */
  site_id: Id | null;
  is_optional: boolean;
}
export type CreateHolidayResponse = HolidayDto;

/* ---------- PATCH /holidays/:id ---------- */

export type UpdateHolidayRequest = Partial<CreateHolidayRequest>;
export type UpdateHolidayResponse = HolidayDto;

/* DELETE /holidays/:id returns 204. */
