"use client";

import { useState } from "react";

import { errorNotice, type Notice } from "@/components/admin-portal/PageNotice";
import { Button, Modal } from "@/components/shared/ui";
import { createWebhook, rotateWebhookSecret, updateWebhook, type WebhookInput } from "@/lib/admin-portal/webhooks";
import type { Webhook } from "@/lib/types";

import { WebhookFormModal } from "./WebhookFormModal";
import { WebhookSecretModal } from "./WebhookSecretModal";

/**
 * The webhook actions shared by the list and the detail page: add, edit, pause / resume, rotate
 * secret. Render `modals` once on the page.
 */
export function useWebhookActions({ onChanged, onNotice }: { onChanged: () => void; onNotice: (n: Notice) => void }) {
  const [form, setForm] = useState<{ open: boolean; webhook: Webhook | null }>({ open: false, webhook: null });
  const [secret, setSecret] = useState<{ url: string; secret: string; rotated: boolean } | null>(null);
  const [rotating, setRotating] = useState<Webhook | null>(null);
  const [busy, setBusy] = useState(false);

  /** POST /webhooks or PATCH /webhooks/:id. Errors are shown in the popup. */
  const save = async (input: WebhookInput) => {
    if (form.webhook) {
      await updateWebhook(form.webhook.id, input);
      onNotice({ tone: "success", text: "Webhook updated." });
    } else {
      const res = await createWebhook(input);
      setSecret({ url: res.webhook.url, secret: res.secret, rotated: false });
    }
    setForm({ open: false, webhook: null });
    onChanged();
  };

  const toggle = async (w: Webhook) => {
    try {
      await updateWebhook(w.id, { isActive: !w.isActive });
      onNotice({ tone: "success", text: w.isActive ? "Webhook paused. No events are sent until you resume it." : "Webhook resumed. New events will be sent." });
      onChanged();
    } catch (e) {
      onNotice(errorNotice(e, "Couldn't change the webhook."));
    }
  };

  const rotate = async () => {
    if (!rotating) return;
    setBusy(true);
    try {
      const res = await rotateWebhookSecret(rotating.id);
      setSecret({ url: rotating.url, secret: res.secret, rotated: true });
      onChanged();
    } catch (e) {
      onNotice(errorNotice(e, "Couldn't rotate the secret."));
    } finally {
      setBusy(false);
      setRotating(null);
    }
  };

  const modals = (
    <>
      <WebhookFormModal open={form.open} webhook={form.webhook} onClose={() => setForm({ open: false, webhook: null })} onSave={save} />
      <WebhookSecretModal shown={secret} onClose={() => setSecret(null)} />
      <Modal
        open={!!rotating}
        onClose={() => setRotating(null)}
        title="Rotate signing secret?"
        subtitle={rotating?.url}
        footer={
          <>
            <Button variant="secondary" onClick={() => setRotating(null)}>Cancel</Button>
            <Button onClick={rotate} disabled={busy}>Rotate secret</Button>
          </>
        }
      >
        <p className="text-[13.5px] leading-6 text-muted">
          A new secret is created and shown once. The old secret stops working at once, so the receiving system must be updated with the new one.
        </p>
      </Modal>
    </>
  );

  return {
    add: () => setForm({ open: true, webhook: null }),
    edit: (w: Webhook) => setForm({ open: true, webhook: w }),
    toggle,
    askRotate: (w: Webhook) => setRotating(w),
    modals,
  };
}
