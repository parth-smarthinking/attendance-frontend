"use client";

import { useState } from "react";
import { TriangleAlert } from "lucide-react";

import { Button, Field, KeyValue, Modal, Textarea } from "@/components/shared/ui";
import { fmtDateTime } from "@/lib/format";
import type { ApiKey } from "@/lib/types";

import { maskKey } from "./api-key-utils";

/** W19 — Revoke with a mandatory reason (saved in the audit log). */
export function ApiKeyRevokeModal({
  apiKey,
  onClose,
  onConfirm,
  busy = false,
}: {
  apiKey: ApiKey | null;
  onClose: () => void;
  onConfirm: (reason: string) => void;
  busy?: boolean;
}) {
  return (
    <Modal open={!!apiKey} onClose={onClose} title="Revoke API key?" subtitle={apiKey?.name}>
      {apiKey && <Body key={apiKey.id} apiKey={apiKey} onClose={onClose} onConfirm={onConfirm} busy={busy} />}
    </Modal>
  );
}

function Body({ apiKey, onClose, onConfirm, busy }: { apiKey: ApiKey; onClose: () => void; onConfirm: (reason: string) => void; busy: boolean }) {
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);
  const invalid = reason.trim().length < 3;

  return (
    <>
      <div className="mb-4 rounded-[var(--radius-control)] border border-line px-4 py-1">
        <KeyValue label="Key" value={<span className="font-mono text-[12.5px]">{maskKey(apiKey.prefix)}</span>} />
        <KeyValue label="Last used" value={apiKey.lastUsedAt ? fmtDateTime(apiKey.lastUsedAt) : "Never"} />
      </div>

      <p className="mb-4 flex items-start gap-2 rounded-[var(--radius-control)] bg-danger-soft px-3 py-2.5 text-[13px] text-[#b3343e]">
        <TriangleAlert size={16} className="mt-0.5 shrink-0" />
        <span>The system using this key stops working immediately. This can&apos;t be undone: create a new key if access is needed again.</span>
      </p>

      <Field label="Reason" required error={touched && invalid ? "A reason is required (at least 3 characters)" : undefined} hint="Saved in the audit log">
        <Textarea value={reason} onChange={(e) => setReason(e.target.value)} onBlur={() => setTouched(true)} placeholder="e.g. Payroll vendor changed" autoFocus />
      </Field>

      <div className="-mx-5 -mb-4 mt-5 flex justify-end gap-2 border-t border-line px-5 py-3">
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button
          variant="danger"
          disabled={busy}
          onClick={() => {
            setTouched(true);
            if (!invalid) onConfirm(reason.trim());
          }}
        >
          Revoke
        </Button>
      </div>
    </>
  );
}
