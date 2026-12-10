"use client";

import { useState } from "react";
import { CircleX } from "lucide-react";

import { Button, Checkbox, Field, Input, Modal } from "@/components/shared/ui";
import type { ApiKeyScope } from "@/lib/types";

import { API_KEY_SCOPES } from "./api-key-utils";

export type ApiKeyInput = { name: string; scopes: ApiKeyScope[] };

/** Create API key: name and permissions. */
export function ApiKeyFormModal({
  open,
  onClose,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  /** Creates the key; a thrown error is shown in the popup. */
  onCreate: (input: ApiKeyInput) => Promise<void>;
}) {
  return (
    <Modal open={open} onClose={onClose} title="Create API key" subtitle="For a payroll or HRMS system that connects to WorkTrack" width={560}>
      {open && <Body onClose={onClose} onCreate={onCreate} />}
    </Modal>
  );
}

function Body({ onClose, onCreate }: { onClose: () => void; onCreate: (input: ApiKeyInput) => Promise<void> }) {
  const [name, setName] = useState("");
  const [scopes, setScopes] = useState<ApiKeyScope[]>(["payroll:read"]);
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nameError = !name.trim() ? "Enter a name" : undefined;
  const scopeError = !scopes.length ? "Choose at least one permission" : undefined;

  const toggle = (s: ApiKeyScope, on: boolean) => setScopes((list) => (on ? [...list, s] : list.filter((x) => x !== s)));

  const submit = async () => {
    setTouched(true);
    if (nameError || scopeError) return;
    setSaving(true);
    setError(null);
    try {
      // Keep the scopes in display order.
      await onCreate({ name: name.trim(), scopes: API_KEY_SCOPES.map((s) => s.value).filter((s) => scopes.includes(s)) });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't create the API key.");
      setSaving(false);
    }
  };

  return (
    <>
      <div className="space-y-5">
        <Field label="Name" required error={touched ? nameError : undefined} hint="Which system uses this key, e.g. Payroll – Tally">
          <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="e.g. Payroll – Tally" autoFocus />
        </Field>

        <div>
          <p className="mb-1.5 text-[13px] font-medium text-ink">
            Permissions<span className="ml-0.5 text-danger">*</span>
          </p>
          <div className="divide-y divide-line rounded-[var(--radius-control)] border border-line">
            {API_KEY_SCOPES.map((s) => (
              <div key={s.value} className="px-3 py-2.5">
                <Checkbox checked={scopes.includes(s.value)} onChange={(on) => toggle(s.value, on)} label={<span className="font-medium">{s.label}</span>} />
                <p className="ml-[26px] mt-0.5 text-[12px] text-muted">{s.hint}</p>
              </div>
            ))}
          </div>
          {touched && scopeError && <p className="mt-1 text-[12px] text-danger">{scopeError}</p>}
        </div>
      </div>

      {error && (
        <p className="mt-4 flex items-start gap-2 rounded-[var(--radius-control)] bg-danger-soft px-3 py-2.5 text-[13px] text-[#b3343e]">
          <CircleX size={16} className="mt-0.5 shrink-0" />
          {error}
        </p>
      )}

      <div className="-mx-5 -mb-4 mt-5 flex justify-end gap-2 border-t border-line px-5 py-3">
        <Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
        <Button onClick={submit} disabled={saving}>{saving ? "Creating…" : "Create key"}</Button>
      </div>
    </>
  );
}
