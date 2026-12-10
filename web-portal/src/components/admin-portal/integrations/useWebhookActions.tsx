"use client";

import { useState } from "react";

import { errorNotice, type Notice } from "@/components/admin-portal/PageNotice";
import { Button, Modal } from "@/components/shared/ui";
import { createWebhook, deleteWebhook, rotateWebhookSecret, sendTestEvent, updateWebhook, type WebhookInput } from "@/lib/admin-portal/webhooks";
import { getCurrentAdmin } from "@/lib/admin-portal/session";
import type { Webhook } from "@/lib/types";

import { WebhookFormModal } from "./WebhookFormModal";
import { WebhookSecretModal } from "./WebhookSecretModal";
import { fmtDuration } from "./webhook-utils";

/**
 * W20 — the webhook actions shared by the list and the detail page: add, edit, pause / resume,
 * send test, rotate secret, delete. Render `modals` once on the page.
 */
export function useWebhookActions({
  onChanged,
  onNotice,
  onDeleted,
}: {
  /** Reload after a change (or a test delivery). */
  onChanged: () => void;
  onNotice: (n: Notice) => void;
  onDeleted?: (w: Webhook) => void;
}) {
  const [form, setForm] = useState<{ open: boolean; webhook: Webhook | null }>({ open: false, webhook: null });
  const [secret, setSecret] = useState<{ url: string; secret: string; rotated: boolean } | null>(null);
  const [confirm, setConfirm] = useState<{ kind: "delete" | "rotate"; webhook: Webhook } | null>(null);
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState<string | null>(null);

  /** POST /webhooks or PATCH /webhooks/:id. Errors are shown in the popup. */
  const save = async (input: WebhookInput) => {
    if (form.webhook) {
      await updateWebhook(form.webhook.id, input);
      onNotice({ tone: "success", text: "Webhook updated." });
    } else {
      const a = getCurrentAdmin();
      const res = await createWebhook(input, { id: a.id, name: a.name });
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

  const sendTest = async (w: Webhook) => {
    setTesting(w.id);
    try {
      const d = await sendTestEvent(w.id);
      onNotice(
        d.success
          ? { tone: "success", text: `Test event delivered: HTTP ${d.httpStatus} in ${fmtDuration(d.durationMs)}.` }
          : { tone: "error", text: `Test event failed: ${d.error ?? `HTTP ${d.httpStatus}`}.` },
      );
      onChanged();
    } catch (e) {
      onNotice(errorNotice(e, "Couldn't send the test event."));
    } finally {
      setTesting(null);
    }
  };

  const applyConfirm = async () => {
    if (!confirm) return;
    const { kind, webhook: w } = confirm;
    setBusy(true);
    try {
      if (kind === "delete") {
        await deleteWebhook(w.id);
        onNotice({ tone: "success", text: "Webhook deleted." });
        onDeleted?.(w);
      } else {
        const res = await rotateWebhookSecret(w.id);
        setSecret({ url: w.url, secret: res.secret, rotated: true });
      }
      onChanged();
    } catch (e) {
      onNotice(errorNotice(e, kind === "delete" ? "Couldn't delete the webhook." : "Couldn't rotate the secret."));
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  };

  const modals = (
    <>
      <WebhookFormModal open={form.open} webhook={form.webhook} onClose={() => setForm({ open: false, webhook: null })} onSave={save} />
      <WebhookSecretModal shown={secret} onClose={() => setSecret(null)} />
      <Modal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={confirm?.kind === "delete" ? "Delete webhook?" : "Rotate signing secret?"}
        subtitle={confirm?.webhook.url}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(null)}>Cancel</Button>
            <Button variant={confirm?.kind === "delete" ? "danger" : "primary"} onClick={applyConfirm} disabled={busy}>
              {confirm?.kind === "delete" ? "Delete" : "Rotate secret"}
            </Button>
          </>
        }
      >
        <p className="text-[13.5px] leading-6 text-muted">
          {confirm?.kind === "delete"
            ? "No more events are sent to this address, and its delivery history is deleted. This can't be undone."
            : "A new secret is created and shown once. The old secret stops working at once, so the receiving system must be updated with the new one."}
        </p>
      </Modal>
    </>
  );

  return {
    add: () => setForm({ open: true, webhook: null }),
    edit: (w: Webhook) => setForm({ open: true, webhook: w }),
    toggle,
    sendTest,
    testing,
    askDelete: (w: Webhook) => setConfirm({ kind: "delete", webhook: w }),
    askRotate: (w: Webhook) => setConfirm({ kind: "rotate", webhook: w }),
    modals,
  };
}
