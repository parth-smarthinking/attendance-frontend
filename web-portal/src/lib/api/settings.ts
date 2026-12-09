/** Settings payloads (BRD 7.8, keys from 5.2). Used by W17 Settings. */

import type { IsoDateTime, UserRef } from "./common";

/** Value type of every setting key. */
export interface SettingValues {
  max_accuracy_m: number;
  max_location_age_s: number;
  default_radius_m: number;
  strict_accuracy_buffer: boolean;
  early_checkin_min: number;
  auto_checkout_after_min: number;
  phone_time_diff_flag_min: number;
  selfie_retention_days: number;
  auto_approve_first_device: boolean;
  otp_expiry_s: number;
  otp_max_attempts: number;
  timezone: string;
}

export type SettingKey = keyof SettingValues;

/* ---------- GET /settings ---------- */

export interface SettingDto<K extends SettingKey = SettingKey> {
  key: K;
  value: SettingValues[K];
  description: string | null;
  updated_by: UserRef | null;
  updated_at: IsoDateTime;
}

export type SettingsResponse = SettingDto[];

/* ---------- PATCH /settings  (Super Admin) ---------- */

/** Only the keys that changed, e.g. { "max_accuracy_m": 40, "strict_accuracy_buffer": true } */
export type UpdateSettingsRequest = Partial<SettingValues>;
export type UpdateSettingsResponse = SettingDto[];
