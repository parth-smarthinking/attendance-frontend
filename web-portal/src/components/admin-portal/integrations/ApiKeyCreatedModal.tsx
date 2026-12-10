"use client";

import { useState } from "react";
import { Check, Copy, TriangleAlert } from "lucide-react";

import { Button, Modal } from "@/components/shared/ui";

import { scopeLabel } from "./api-key-utils";
import type { ApiKey } from "@/lib/types";

/** W19 — the full key, shown once right after it is created. */
export function ApiKeyCreatedModal({ created, onClose }: { created: { apiKey: ApiKey; key: string } | null; onClose: () => void }) {
  return (
    <Modal open={!!created} onClose={onClose} title="API key created" subtitle={created?.apiKey.name} width={560}>
      {created && <Body key={created.apiKey.id} created={created} onClose={onClose} />}
    </Modal>
  );
}

function Body({ created, onClose }: { created: { apiKey: ApiKey; key: string }; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(created.key);
      setCopied(true);
      setCopyFailed(false);
    } catch {
      setCopyFailed(true);
    }
  };

  return (
    <>
      <p className="mb-4 flex items-start gap-2 rounded-[var(--radius-control)] bg-warning-soft px-3 py-2.5 text-[13px] text-[#a86a10]">
        <TriangleAlert size={16} className="mt-0.5 shrink-0" />
        <span>
          <b>Copy it now, you won&apos;t be able to see it again.</b> Store it in the other system&apos;s settings or a password manager. If it&apos;s lost,
          revoke it and create a new one.
        </span>
      </p>

      <p className="mb-1.5 text-[13px] font-medium text-ink">Your API key</p>
      <div className="flex items-stretch gap-2">
        <code className="min-w-0 flex-1 select-all break-all rounded-[var(--radius-control)] border border-line bg-porcelain px-3 py-2.5 font-mono text-[13px] text-ink">
          {created.key}
        </code>
        <Button variant={copied ? "success" : "primary"} onClick={copy} className="shrink-0">
          {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      {copyFailed && <p className="mt-1 text-[12px] text-danger">Couldn&apos;t copy automatically. Select the key and copy it by hand.</p>}

      <p className="mt-4 text-[12.5px] text-muted">
        Permissions: {created.apiKey.scopes.map(scopeLabel).join(", ")}. The other system sends it in the <code className="font-mono">Authorization: Bearer</code>{" "}
        header.
      </p>

      <div className="-mx-5 -mb-4 mt-5 flex justify-end gap-2 border-t border-line px-5 py-3">
        <Button variant={copied ? "primary" : "secondary"} onClick={onClose}>
          {copied ? "Done" : "Close"}
        </Button>
      </div>
    </>
  );
}
