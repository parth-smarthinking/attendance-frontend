"use client";

import { useState } from "react";
import { Check, Copy, TriangleAlert } from "lucide-react";

import { Button, Modal } from "@/components/shared/ui";

/** W20 — the full signing secret, shown once after the webhook is added or the secret is rotated. */
export function WebhookSecretModal({ shown, onClose }: { shown: { url: string; secret: string; rotated: boolean } | null; onClose: () => void }) {
  return (
    <Modal open={!!shown} onClose={onClose} title={shown?.rotated ? "New signing secret" : "Webhook added"} subtitle={shown?.url} width={560}>
      {shown && <Body key={shown.secret} shown={shown} onClose={onClose} />}
    </Modal>
  );
}

function Body({ shown, onClose }: { shown: { url: string; secret: string; rotated: boolean }; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shown.secret);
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
          <b>Copy it now, you won&apos;t be able to see it again.</b>{" "}
          {shown.rotated ? "The old secret has stopped working: update the receiving system with this one." : "Give it to the team that runs the receiving system."}
        </span>
      </p>

      <p className="mb-1.5 text-[13px] font-medium text-ink">Signing secret</p>
      <div className="flex items-stretch gap-2">
        <code className="min-w-0 flex-1 select-all break-all rounded-[var(--radius-control)] border border-line bg-porcelain px-3 py-2.5 font-mono text-[13px] text-ink">
          {shown.secret}
        </code>
        <Button variant={copied ? "success" : "primary"} onClick={copy} className="shrink-0">
          {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      {copyFailed && <p className="mt-1 text-[12px] text-danger">Couldn&apos;t copy automatically. Select the secret and copy it by hand.</p>}

      <p className="mt-4 text-[12.5px] leading-5 text-muted">
        Every event is signed with this secret in the <code className="font-mono">X-WorkTrack-Signature</code> header, so the receiving system can check that
        the message really comes from WorkTrack.
      </p>

      <div className="-mx-5 -mb-4 mt-5 flex justify-end gap-2 border-t border-line px-5 py-3">
        <Button variant={copied ? "primary" : "secondary"} onClick={onClose}>
          {copied ? "Done" : "Close"}
        </Button>
      </div>
    </>
  );
}
