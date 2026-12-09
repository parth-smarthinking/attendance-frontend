/** Holiday payloads (BRD 7.5). Used by W15 Holidays (calendar, list and form). */

import type { Id, IsoDate, ListQuery } from "./common";

/* ---------- GET /holidays?year=2026 ---------- */

export interface HolidayListQuery extends ListQuery {
  year?: number;
  /** Company-wide plus this site's holidays. */
  site_id?: Id;
}

export interface HolidayDto {
  id: Id;
  holiday_date: IsoDate;
  /** "Monday", "Tuesday"… */
  day: string;
  name: string;
  /** null = all sites */
  site_id: Id | null;
  site_name: string | null;
  is_optional: boolean;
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
