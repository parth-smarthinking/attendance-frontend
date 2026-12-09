"use client";

import { Field, Input, Select, Toggle } from "@/components/shared/ui";
import { cn } from "@/lib/cn";
import { humanize } from "@/lib/format";
import type { Setting } from "@/lib/types";

export const TIMEZONES = ["Asia/Kolkata", "Asia/Dubai", "Asia/Singapore", "Asia/Dhaka", "Europe/London", "UTC"];

const UNIT_TOKENS = new Set(["m", "s", "min", "days"]);

/** "max_accuracy_m" → "Max accuracy" (the unit is shown as an input suffix instead). */
export function settingLabel(key: string) {
  const parts = key.split("_");
  if (parts.length > 1 && UNIT_TOKENS.has(parts[parts.length - 1])) parts.pop();
  return humanize(parts.join("_")).replace(/\botp\b/i, "OTP");
}

export type SettingValue = Setting["value"];

/** Validation for one value; returns an error message or null. */
export function validateSetting(s: Setting, raw: SettingValue): string | null {
  if (s.key === "min_app_version" && !/^\d+\.\d+\.\d+$/.test(String(raw))) return "Use the form 1.2.3";
  if (s.key === "privacy_policy_url" && raw !== "" && !/^https:\/\/\S+$/.test(String(raw))) return "Must be an https:// link, or blank";
  if (s.key === "privacy_policy_version" && !String(raw).trim()) return "Required";
  if (typeof s.value !== "number") return null;
  if (raw === "" || raw === null || Number.isNaN(Number(raw))) return "Enter a number";
  if (!Number.isInteger(Number(raw))) return "Whole numbers only";
  if (Number(raw) < 0) return "Must be 0 or more";
  return null;
}

export function SettingField({
  setting,
  value,
  dirty,
  error,
  disabled,
  onChange,
}: {
  setting: Setting;
  value: SettingValue;
  dirty: boolean;
  error: string | null;
  disabled: boolean;
  onChange: (v: SettingValue) => void;
}) {
  const label = (
    <span className="flex items-center gap-2">
      {settingLabel(setting.key)}
      <code className="rounded bg-porcelain px-1.5 py-px text-[11px] font-normal text-muted">{setting.key}</code>
      {dirty && <span className="h-1.5 w-1.5 rounded-full bg-warning" title="Unsaved change" />}
    </span>
  );

  if (typeof setting.value === "boolean") {
    return (
      <div>
        <span className="mb-1.5 block text-[13px] font-medium text-ink">{label}</span>
        <div className={cn("flex h-10 items-center rounded-[var(--radius-control)] border border-line-strong px-3", disabled && "pointer-events-none bg-porcelain opacity-70")}>
          <Toggle checked={Boolean(value)} onChange={onChange} label={value ? "Enabled" : "Disabled"} />
        </div>
        <span className="mt-1 block text-[12px] text-muted">{setting.description}</span>
      </div>
    );
  }

  if (setting.key === "timezone") {
    return (
      <Field label={label} hint={setting.description}>
        <Select value={String(value)} onChange={(e) => onChange(e.target.value)} disabled={disabled}>
          {TIMEZONES.map((tz) => (
            <option key={tz} value={tz}>{tz}</option>
          ))}
        </Select>
      </Field>
    );
  }

  if (typeof setting.value === "string") {
    return (
      <Field label={label} hint={setting.description} error={error}>
        <Input
          value={String(value)}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          className={cn(error && "border-danger focus:border-danger focus:ring-danger/15")}
        />
      </Field>
    );
  }

  return (
    <Field label={label} hint={setting.description} error={error}>
      <div className="relative">
        <Input
          type="number"
          inputMode="numeric"
          min={0}
          step={1}
          value={String(value)}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
          className={cn(setting.unit && "pr-14", error && "border-danger focus:border-danger focus:ring-danger/15")}
        />
        {setting.unit && (
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[13px] text-subtle">{setting.unit}</span>
        )}
      </div>
    </Field>
  );
}
