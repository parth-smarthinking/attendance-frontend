/** Settings payloads (BRD 7.8, keys from 5.2). Used by W17 Settings. */

import type { IsoDateTime } from "./common";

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
  /** Force an app update below this version, e.g. "1.2.0" (NFR-13). */
  min_app_version: string;
  /** Public HTTPS link shown on the consent screen; "" = none. */
  privacy_policy_url: string;
  /** Raising it asks every user to accept again (NFR-07). */
  privacy_policy_version: string;
}

export type SettingKey = keyof SettingValues;

/* ---------- GET /settings  (also returns Phase 2 keys, which the portal ignores) ---------- */

export interface SettingDto<K extends SettingKey = SettingKey> {
  key: K;
  value: SettingValues[K];
  /** Built-in default, used until the key is first saved. */
  default: SettingValues[K];
  description: string | null;
  updated_by: { id: string; full_name: string } | null;
  /** null = never changed. */
  updated_at: IsoDateTime | null;
}

export type SettingsResponse = SettingDto[];

/* ---------- PATCH /settings  (Super Admin) ---------- */

/** Only the keys that changed, e.g. { "max_accuracy_m": 40, "strict_accuracy_buffer": true } */
export type UpdateSettingsRequest = Partial<SettingValues>;
export type UpdateSettingsResponse = SettingDto[];
