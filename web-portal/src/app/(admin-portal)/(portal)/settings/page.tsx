"use client";

import { useMemo, useState } from "react";
import { AppWindow, Camera, CircleCheck, ClipboardList, Globe, KeyRound, Lock, MapPin, RotateCcw, Save, ShieldCheck, Smartphone, X, type LucideIcon } from "lucide-react";

import { PageHeader } from "@/components/shared/layout/PageHeader";
import { SettingField, settingLabel, validateSetting, type SettingValue } from "@/components/admin-portal/settings/SettingField";
import { Badge, Button, Card, CardHeader } from "@/components/shared/ui";
import { cn } from "@/lib/cn";
import { fmtRole } from "@/lib/format";
import { LoadState } from "@/components/admin-portal/PageNotice";
import { listSettings, updateSettings } from "@/lib/admin-portal/api";
import { errorMessage, isApiError } from "@/lib/api";
import { useAsync } from "@/lib/use-async";
import { useCurrentAdmin } from "@/lib/admin-portal/session";
import type { Setting } from "@/lib/types";

type Group = Setting["group"];
type Values = Record<string, SettingValue>;

const GROUPS: { group: Group; icon: LucideIcon; text: string }[] = [
  { group: "Location", icon: MapPin, text: "GPS accuracy, freshness and geofence defaults" },
  { group: "Attendance", icon: ClipboardList, text: "Check-in window, auto check-out and clock checks" },
  { group: "Selfie", icon: Camera, text: "Selfie storage and retention" },
  { group: "Devices", icon: Smartphone, text: "Device binding and approval" },
  { group: "Security", icon: KeyRound, text: "OTP login limits" },
  { group: "App", icon: AppWindow, text: "Minimum app version and privacy policy" },
  { group: "General", icon: Globe, text: "Business timezone" },
];

const valuesOf = (list: Setting[]): Values => Object.fromEntries(list.map((s) => [s.key, s.value]));

/** W16 — System settings (Super Admin only). Saving writes an audit entry per changed key. */
export default function SettingsPage() {
  const admin = useCurrentAdmin();
  const canEdit = admin.role === "SUPER_ADMIN";
  const [group, setGroup] = useState<Group>("Location");
  const { data, error, loading, reload } = useAsync(listSettings, []);
  const [fresh, setFresh] = useState<Setting[] | null>(null);
  const settings = useMemo(() => fresh ?? data ?? [], [fresh, data]);
  const saved = useMemo(() => valuesOf(settings), [settings]);
  const [edits, setEdits] = useState<Values>({});
  const values = useMemo(() => ({ ...saved, ...edits }), [saved, edits]);
  const [banner, setBanner] = useState<string[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});

  const dirtyKeys = useMemo(() => settings.filter((s) => values[s.key] !== saved[s.key]).map((s) => s.key), [settings, values, saved]);
  const errors = useMemo(
    () => Object.fromEntries(settings.map((s) => [s.key, validateSetting(s, values[s.key]) ?? serverErrors[s.key] ?? null])),
    [settings, values, serverErrors],
  );
  const hasErrors = Object.values(errors).some(Boolean);
  const meta = GROUPS.find((g) => g.group === group)!;
  const groupSettings = settings.filter((s) => s.group === group);

  const change = (key: string, v: SettingValue) => {
    setEdits((prev) => ({ ...prev, [key]: v }));
    setServerErrors(({ [key]: _drop, ...rest }) => rest);
    setBanner(null);
  };

  /** PATCH /settings with only the changed keys; the server validates and audits them. */
  const save = async () => {
    if (!canEdit || hasErrors || !dirtyKeys.length) return;
    setSaving(true);
    setSaveError("");
    try {
      const keys = dirtyKeys;
      setFresh(await updateSettings(Object.fromEntries(keys.map((k) => [k, values[k]]))));
      setEdits({});
      setBanner(keys);
    } catch (e) {
      const fields = isApiError(e) ? ((e.details as { fields?: { field: string; message: string }[] }).fields ?? []) : [];
      setServerErrors(Object.fromEntries(fields.filter((f) => typeof f === "object").map((f) => [f.field, f.message])));
      setSaveError(errorMessage(e, "Couldn't save the settings."));
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    setEdits({});
    setServerErrors({});
    setBanner(null);
  };

  if (!data) {
    return (
      <>
        <PageHeader title="Settings" subtitle="System-wide rules for location, attendance, selfies, devices and login" breadcrumbs={[{ label: "Settings" }]} />
        <LoadState loading={loading} error={error} onRetry={reload} label="settings" />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Settings"
        subtitle="System-wide rules for location, attendance, selfies, devices and login"
        breadcrumbs={[{ label: "Settings" }]}
        actions={
          dirtyKeys.length > 0 && (
            <Badge tone="amber" dot>
              {dirtyKeys.length} unsaved change{dirtyKeys.length > 1 ? "s" : ""}
            </Badge>
          )
        }
      />

      <div
        className={cn(
          "mb-6 flex items-start gap-3 rounded-[var(--radius-card)] border px-4 py-3 text-[13.5px]",
          canEdit ? "border-primary/25 bg-primary-soft text-navy" : "border-warning/30 bg-warning-soft text-[#a86a10]",
        )}
      >
        {canEdit ? <ShieldCheck size={18} className="mt-0.5 shrink-0" /> : <Lock size={18} className="mt-0.5 shrink-0" />}
        <span>
          Only <span className="font-semibold">Super Admin</span> can edit system settings. You are signed in as{" "}
          <span className="font-semibold">{admin.name}</span> ({fmtRole(admin.role)})
          {canEdit ? ". Every saved change is recorded in the audit log." : ", so these settings are read-only."}
        </span>
      </div>

      {banner && (
        <div role="status" className="mb-6 flex items-start gap-3 rounded-[var(--radius-card)] border border-success/30 bg-success-soft px-4 py-3 text-[13.5px] text-[#0f7a58]">
          <CircleCheck size={18} className="mt-0.5 shrink-0" />
          <span className="flex-1">
            Saved {banner.length} setting{banner.length > 1 ? "s" : ""}: {banner.map(settingLabel).join(", ")}. The change is recorded in the audit log
            with the old and new values.
          </span>
          <button type="button" onClick={() => setBanner(null)} aria-label="Dismiss" className="opacity-70 hover:opacity-100">
            <X size={16} />
          </button>
        </div>
      )}

      {saveError && (
        <div role="alert" className="mb-6 flex items-start gap-3 rounded-[var(--radius-card)] border border-danger/30 bg-danger-soft px-4 py-3 text-[13.5px] text-danger">
          <X size={18} className="mt-0.5 shrink-0" />
          <span>{saveError}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        {/* Group list */}
        <nav className="h-fit overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface shadow-[var(--shadow-card)]">
          {GROUPS.map(({ group: g, icon: Icon }) => {
            const active = g === group;
            const dirty = settings.some((s) => s.group === g && dirtyKeys.includes(s.key));
            const count = settings.filter((s) => s.group === g).length;
            return (
              <button
                key={g}
                type="button"
                onClick={() => setGroup(g)}
                className={cn(
                  "flex w-full items-center gap-3 border-b border-line px-4 py-3.5 text-left text-[14px] transition-colors last:border-b-0",
                  active ? "bg-primary font-semibold text-white" : "text-ink hover:bg-porcelain",
                )}
              >
                <Icon size={17} className={active ? "text-white" : "text-subtle"} />
                <span className="flex-1">{g}</span>
                {dirty && <span className={cn("h-2 w-2 rounded-full", active ? "bg-white" : "bg-warning")} title="Unsaved changes" />}
                <span className={cn("text-[12px]", active ? "text-white/80" : "text-subtle")}>{count}</span>
              </button>
            );
          })}
        </nav>

        {/* Form */}
        <Card>
          <CardHeader title={`${group} settings`} subtitle={meta.text} icon={<meta.icon size={18} />} />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
            className="px-5 py-5"
          >
            <div className="grid gap-x-6 gap-y-5 md:grid-cols-2">
              {groupSettings.map((s) => (
                <SettingField
                  key={s.key}
                  setting={s}
                  value={values[s.key]}
                  dirty={dirtyKeys.includes(s.key)}
                  error={errors[s.key]}
                  disabled={!canEdit}
                  onChange={(v) => change(s.key, v)}
                />
              ))}
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Button type="submit" size="lg" className="flex-1" disabled={!canEdit || !dirtyKeys.length || hasErrors || saving}>
                <Save size={16} /> {saving ? "Saving…" : "Save changes"}{dirtyKeys.length ? ` (${dirtyKeys.length})` : ""}
              </Button>
              <Button variant="secondary" size="lg" onClick={reset} disabled={!dirtyKeys.length}>
                <RotateCcw size={16} /> Reset
              </Button>
            </div>
            <p className="mt-3 text-[12px] text-muted">
              Save applies changes across all groups. Changes take effect on the next punch.
            </p>
          </form>
        </Card>
      </div>
    </>
  );
}
