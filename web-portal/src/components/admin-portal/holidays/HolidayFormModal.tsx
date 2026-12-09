"use client";

import { useState } from "react";

import { Button, Checkbox, Field, Input, Modal, Select } from "@/components/shared/ui";
import { fmtLongDate } from "@/lib/format";
import type { Holiday, Site } from "@/lib/types";

type Errors = Partial<Record<"date" | "name", string>>;

/** W14 — add / edit holiday. Mount with a `key` so it resets per holiday. */
export function HolidayFormModal({
  open,
  holiday,
  defaultDate,
  existing,
  sites,
  onClose,
  onSave,
  saving = false,
}: {
  open: boolean;
  holiday: Holiday | null;
  defaultDate?: string;
  existing: Holiday[];
  sites: Site[];
  onClose: () => void;
  onSave: (h: Holiday) => void;
  saving?: boolean;
}) {
  const [date, setDate] = useState(holiday?.date ?? defaultDate ?? "");
  const [name, setName] = useState(holiday?.name ?? "");
  const [siteId, setSiteId] = useState(holiday?.siteId ?? "");
  const [optional, setOptional] = useState(holiday?.isOptional ?? false);
  const [errors, setErrors] = useState<Errors>({});

  const submit = () => {
    const e: Errors = {};
    if (!date) e.date = "Date is required";
    if (!name.trim()) e.name = "Name is required";
    else if (name.trim().length > 100) e.name = "At most 100 characters";
    if (date && existing.some((h) => h.id !== holiday?.id && h.date === date && (h.siteId ?? "") === siteId)) {
      e.date = `A holiday already exists on this date for ${siteId ? "this site" : "all sites"}`;
    }
    setErrors(e);
    if (Object.keys(e).length) return;
    onSave({ id: holiday?.id ?? "", date, name: name.trim(), siteId: siteId || null, isOptional: optional });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={holiday ? "Edit holiday" : "Add holiday"}
      subtitle={date ? fmtLongDate(date) : "Pick a date and who it applies to"}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={saving}>{saving ? "Saving…" : holiday ? "Save changes" : "Add holiday"}</Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date" required error={errors.date}>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Applies to">
            <Select value={siteId} onChange={(e) => setSiteId(e.target.value)}>
              <option value="">All sites</option>
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                  {s.status === "INACTIVE" ? " (inactive)" : ""}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="Name" required error={errors.name}>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Republic Day" autoFocus />
        </Field>
        <div className="rounded-[var(--radius-control)] border border-line px-3 py-2.5">
          <Checkbox checked={optional} onChange={setOptional} label="Optional holiday" />
          <p className="ml-6 mt-0.5 text-[12px] text-muted">Shown as optional (restricted) in the holiday calendar.</p>
        </div>
      </div>
    </Modal>
  );
}
