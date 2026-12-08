/** Shift payloads (BRD 7.5). Used by W14 Shifts and the shift form. */

import type { Id, IsoDateTime, ListQuery, TimeOfDay } from "./common";

/* ---------- GET /shifts ---------- */

export interface ShiftListQuery extends ListQuery {
  is_active?: boolean;
}

export interface ShiftDto {
  id: Id;
  name: string;
  start_time: TimeOfDay;
  end_time: TimeOfDay;
  /** true when end_time < start_time */
  is_night_shift: boolean;
  grace_min: number;
  half_day_min: number;
  full_day_min: number;
  /** null = use the global setting early_checkin_min */
  early_checkin_min: number | null;
  /** 0 = Sunday … 6 = Saturday */
  week_off_days: number[];
  is_active: boolean;
  users_count: number;
  created_at: IsoDateTime;
  updated_at: IsoDateTime;
}

/* ---------- POST /shifts ---------- */

export interface CreateShiftRequest {
  name: string;
  start_time: TimeOfDay;
  end_time: TimeOfDay;
  grace_min: number;
  half_day_min: number;
  full_day_min: number;
  early_checkin_min: number | null;
  week_off_days: number[];
  is_active?: boolean;
}
export type CreateShiftResponse = ShiftDto;

/* ---------- PATCH /shifts/:id  (applies to future days only) ---------- */

export type UpdateShiftRequest = Partial<CreateShiftRequest>;
export type UpdateShiftResponse = ShiftDto;
