"use client";

import { TriangleAlert } from "lucide-react";

import { Button, KeyValue, Modal } from "@/components/shared/ui";
import { fmtDateTime } from "@/lib/format";
import type { ApiKey } from "@/lib/types";

import { maskKey } from "./api-key-utils";

/** Revoke confirmation. The change is saved in the audit log. */
export function ApiKeyRevokeModal({
  apiKey,
  onClose,
  onConfirm,
  busy = false,
}: {
  apiKey: ApiKey | null;
  onClose: () => void;
  onConfirm: () => void;
  busy?: boolean;
}) {
  return (
    <Modal
      open={!!apiKey}
      onClose={onClose}
      title="Revoke API key?"
      subtitle={apiKey?.name}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button variant="danger" onClick={onConfirm} disabled={busy}>Revoke</Button>
        </>
      }
    >
      {apiKey && (
        <>
          <div className="mb-4 rounded-[var(--radius-control)] border border-line px-4 py-1">
            <KeyValue label="Key" value={<span className="font-mono text-[12.5px]">{maskKey(apiKey.prefix)}</span>} />
            <KeyValue label="Last used" value={apiKey.lastUsedAt ? fmtDateTime(apiKey.lastUsedAt) : "Never"} />
          </div>
          <p className="flex items-start gap-2 rounded-[var(--radius-control)] bg-danger-soft px-3 py-2.5 text-[13px] text-[#b3343e]">
            <TriangleAlert size={16} className="mt-0.5 shrink-0" />
            <span>The system using this key stops working immediately. To give it access again, create a new key.</span>
          </p>
        </>
      )}
    </Modal>
  );
}
