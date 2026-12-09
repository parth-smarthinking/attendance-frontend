"use client";

import { useState } from "react";
import { Moon } from "lucide-react";

import { Button, Field, Input, Modal, Toggle } from "@/components/shared/ui";
import { cn } from "@/lib/cn";
import { fmtMinutes, WEEKDAYS } from "@/lib/format";
import { listSettings } from "@/lib/admin-portal/api";
import { useAsync } from "@/lib/use-async";

import { isNight, shiftLengthMin } from "./shift-utils";

import type { ShiftRow } from "@/lib/admin-portal/api";

export type { ShiftRow };

type Errors = Partial<Record<"name" | "start" | "end" | "grace" | "halfDay" | "fullDay" | "early" | "weekOff", string>>;


/** W13 — add / edit shift form in a modal. Mount with a `key` so it resets per shift. */
export function ShiftFormModal({
  open,
  shift,
  existing,
  onClose,
  onSave,
  saving = false,
}: {
  open: boolean;
  shift: ShiftRow | null;
  existing: ShiftRow[];
  onClose: () => void;
  onSave: (s: ShiftRow) => void;
  saving?: boolean;
}) {
  // Global default from settings (BRD 5.2: early_checkin_min, 60 unless changed).
  const { data: settings } = useAsync(listSettings, []);
  const GLOBAL_EARLY_MIN = Number(settings?.find((s) => s.key === "early_checkin_min")?.value ?? 60);
  const [name, setName] = useState(shift?.name ?? "");
  const [start, setStart] = useState(shift?.start ?? "09:30");
  const [end, setEnd] = useState(shift?.end ?? "18:30");
  const [grace, setGrace] = useState(String(shift?.graceMin ?? 10));
  const [halfDay, setHalfDay] = useState(String(shift?.halfDayMin ?? 240));
  const [fullDay, setFullDay] = useState(String(shift?.fullDayMin ?? 480));
  const [early, setEarly] = useState(shift?.earlyCheckInMin != null ? String(shift.earlyCheckInMin) : "");
  const [weekOff, setWeekOff] = useState<number[]>(shift?.weekOffDays ?? [0]);
  const [active, setActive] = useState(shift?.isActive ?? true);
  const [errors, setErrors] = useState<Errors>({});

  const night = isNight(start, end);
  const length = start && end ? shiftLengthMin(start, end) : 0;

  const intIn = (v: string, min: number, max: number) => {
    const n = Number(v);
    return v.trim() !== "" && Number.isInteger(n) && n >= min && n <= max;
  };

  const submit = () => {
    const e: Errors = {};
    if (!name.trim()) e.name = "Name is required";
    else if (existing.some((s) => s.name.trim().toLowerCase() === name.trim().toLowerCase() && s.id !== shift?.id))
      e.name = "A shift with this name already exists";
    if (!start) e.start = "Start time is required";
    if (!end) e.end = "End time is required";
    if (start && end && start === end) e.end = "End must differ from start";
    if (!intIn(grace, 0, 240)) e.grace = "0–240 min";
    if (!intIn(halfDay, 1, 1440)) e.halfDay = "1–1440 min";
    if (!intIn(fullDay, 1, 1440)) e.fullDay = "1–1440 min";
    else if (intIn(halfDay, 1, 1440) && Number(fullDay) <= Number(halfDay)) e.fullDay = "Must be more than half day";
    if (early !== "" && !intIn(early, 0, 720)) e.early = "0–720 min, or blank for global";
    if (weekOff.length === 7) e.weekOff = "At least one working day is required";
    setErrors(e);
    if (Object.keys(e).length) return;
    onSave({
      id: shift?.id ?? "",
      name: name.trim(),
      start,
      end,
      isNightShift: night,
      graceMin: Number(grace),
      halfDayMin: Number(halfDay),
      fullDayMin: Number(fullDay),
      earlyCheckInMin: early === "" ? null : Number(early),
      weekOffDays: [...weekOff].sort(),
      isActive: active,
      users: shift?.users ?? 0,
    });
  };

  const toggleDay = (d: number) => setWeekOff((w) => (w.includes(d) ? w.filter((x) => x !== d) : [...w, d]));

  return (
    <Modal
      open={open}
      onClose={onClose}
      width={600}
      title={shift ? `Edit shift · ${shift.name}` : "Add shift"}
      subtitle="Timings and rules used to compute attendance status"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={saving}>{saving ? "Saving…" : shift ? "Save changes" : "Add shift"}</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Name" required error={errors.name}>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. General" autoFocus />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Start" required error={errors.start}>
            <Input type="time" value={start} onChange={(e) => setStart(e.target.value)} />
          </Field>
          <Field label="End" required error={errors.end}>
            <Input type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
          </Field>
        </div>

        {start && end && start !== end && (
          <div
            className={cn(
              "flex items-center gap-2 rounded-[var(--radius-control)] px-3 py-2 text-[13px]",
              night ? "bg-[#e8edf6] text-navy" : "bg-porcelain text-muted",
            )}
          >
            {night && <Moon size={14} />}
            {night
              ? `Night shift detected: ends next day. Length ${fmtMinutes(length)}.`
              : `Day shift. Length ${fmtMinutes(length)}.`}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Field label="Grace (min)" error={errors.grace}>
            <Input type="number" min={0} value={grace} onChange={(e) => setGrace(e.target.value)} />
          </Field>
          <Field label="Half day (min)" error={errors.halfDay}>
            <Input type="number" min={1} value={halfDay} onChange={(e) => setHalfDay(e.target.value)} />
          </Field>
          <Field label="Full day (min)" error={errors.fullDay}>
            <Input type="number" min={1} value={fullDay} onChange={(e) => setFullDay(e.target.value)} />
          </Field>
          <Field label="Early check-in" error={errors.early}>
            <Input type="number" min={0} value={early} onChange={(e) => setEarly(e.target.value)} placeholder={`Global (${GLOBAL_EARLY_MIN})`} />
          </Field>
        </div>
        <p className="-mt-2 text-[12px] text-muted">Early check-in: minutes before start a punch is accepted. Blank uses the global setting.</p>

        <div>
          <span className="mb-1.5 block text-[13px] font-medium text-ink">Week off days</span>
          <div className="flex flex-wrap gap-2">
            {WEEKDAYS.map((d, i) => {
              const on = weekOff.includes(i);
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleDay(i)}
                  className={cn(
                    "h-8 min-w-12 rounded-full border px-3 text-[13px] font-medium transition-colors",
                    on ? "border-primary bg-primary text-white" : "border-line-strong bg-white text-muted hover:text-ink",
                  )}
                >
                  {d}
                </button>
              );
            })}
          </div>
          {errors.weekOff && <p className="mt-1 text-[12px] text-danger">{errors.weekOff}</p>}
        </div>

        <div className="flex items-center justify-between rounded-[var(--radius-control)] border border-line px-3 py-2.5">
          <span className="text-[13px] font-medium text-ink">Status</span>
          <Toggle checked={active} onChange={setActive} label={<span className="w-14 text-[13px]">{active ? "Active" : "Inactive"}</span>} />
        </div>
      </div>
    </Modal>
  );
}
