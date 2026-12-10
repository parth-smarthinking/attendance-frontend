"use client";

import { useState } from "react";
import { CircleX } from "lucide-react";

import { Button, Checkbox, Field, Input, Modal, Toggle } from "@/components/shared/ui";
import type { WebhookInput } from "@/lib/admin-portal/webhooks";
import type { Webhook, WebhookEvent } from "@/lib/types";

import { WEBHOOK_EVENT_GROUPS, WEBHOOK_EVENTS } from "./webhook-utils";

/** W20 — Add / Edit webhook: URL, events, active. */
export function WebhookFormModal({
  open,
  webhook,
  onClose,
  onSave,
}: {
  open: boolean;
  /** null = add. */
  webhook: Webhook | null;
  onClose: () => void;
  /** Saves; a thrown error is shown in the popup. */
  onSave: (input: WebhookInput) => Promise<void>;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={webhook ? "Edit webhook" : "Add webhook"}
      subtitle={webhook ? webhook.url : "Send events to another system the moment they happen"}
      width={600}
    >
      {open && <Body key={webhook?.id ?? "new"} webhook={webhook} onClose={onClose} onSave={onSave} />}
    </Modal>
  );
}

function Body({ webhook, onClose, onSave }: { webhook: Webhook | null; onClose: () => void; onSave: (input: WebhookInput) => Promise<void> }) {
  const [url, setUrl] = useState(webhook?.url ?? "");
  const [events, setEvents] = useState<WebhookEvent[]>(webhook?.events ?? []);
  const [active, setActive] = useState(webhook?.isActive ?? true);
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const urlError = !url.trim() ? "Enter the address to send events to" : !/^https:\/\/[^\s/]+\.[^\s]+$/i.test(url.trim()) ? "Enter a full https:// address" : undefined;
  const eventsError = !events.length ? "Choose at least one event" : undefined;

  const toggle = (e: WebhookEvent, on: boolean) => setEvents((list) => (on ? [...list, e] : list.filter((x) => x !== e)));
  const allOn = events.length === WEBHOOK_EVENTS.length;

  const submit = async () => {
    setTouched(true);
    if (urlError || eventsError) return;
    setSaving(true);
    setError(null);
    try {
      await onSave({ url: url.trim(), events: WEBHOOK_EVENTS.filter((e) => events.includes(e)), isActive: active });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save the webhook.");
      setSaving(false);
    }
  };

  return (
    <>
      <div className="space-y-5">
        <Field label="URL" required error={touched ? urlError : undefined} hint="Where to send events. Must start with https://">
          <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://payroll.example.com/hooks/worktrack" autoFocus={!webhook} spellCheck={false} />
        </Field>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <p className="text-[13px] font-medium text-ink">
              Events<span className="ml-0.5 text-danger">*</span>
            </p>
            <button type="button" className="text-[12.5px] font-medium text-primary hover:underline" onClick={() => setEvents(allOn ? [] : WEBHOOK_EVENTS)}>
              {allOn ? "Clear all" : "Select all"}
            </button>
          </div>
          <div className="divide-y divide-line rounded-[var(--radius-control)] border border-line">
            {WEBHOOK_EVENT_GROUPS.map((g) => (
              <div key={g.group} className="px-3 py-2.5">
                <p className="mb-1.5 text-[11.5px] font-semibold uppercase tracking-wide text-subtle">{g.group}</p>
                <div className="space-y-1.5">
                  {g.events.map((e) => (
                    <div key={e.value} className="flex flex-wrap items-baseline gap-x-2">
                      <Checkbox checked={events.includes(e.value)} onChange={(on) => toggle(e.value, on)} label={<span className="font-mono text-[12.5px]">{e.value}</span>} />
                      <span className="text-[12px] text-muted">{e.hint}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          {touched && eventsError && <p className="mt-1 text-[12px] text-danger">{eventsError}</p>}
        </div>

        <div>
          <Toggle checked={active} onChange={setActive} label={active ? "Active" : "Paused"} />
          <p className="mt-1 text-[12px] text-muted">{active ? "Events are sent as they happen." : "No events are sent while paused."}</p>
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
        <Button onClick={submit} disabled={saving}>{saving ? "Saving…" : webhook ? "Save changes" : "Add webhook"}</Button>
      </div>
    </>
  );
}
