"use client";

import { KeyValue, Modal } from "@/components/shared/ui";
import { DeliveryResultBadge } from "@/components/shared/ui/status";
import { fmtDateTime } from "@/lib/format";
import type { WebhookDelivery } from "@/lib/types";

import { MAX_DELIVERY_ATTEMPTS } from "./webhook-utils";

/** One delivery: the result, and the exact JSON body that was sent. */
export function WebhookDeliveryModal({ delivery, url, onClose }: { delivery: WebhookDelivery | null; url: string; onClose: () => void }) {
  const d = delivery;
  return (
    <Modal open={!!d} onClose={onClose} title="Delivery details" subtitle={d ? `${d.event} · ${fmtDateTime(d.createdAt)}` : undefined} width={720}>
      {d && (
        <>
          <div className="mb-5 grid gap-x-6 rounded-[var(--radius-control)] border border-line px-4 py-1 sm:grid-cols-2">
            <KeyValue label="Result" value={<DeliveryResultBadge status={d.status} httpStatus={d.httpStatus} />} />
            <KeyValue label="Attempts" value={`${d.attempts} of ${MAX_DELIVERY_ATTEMPTS}`} />
            <KeyValue label="Delivered" value={d.deliveredAt ? fmtDateTime(d.deliveredAt) : "–"} />
            <KeyValue label="Delivery ID" value={<span className="font-mono text-[12px]">{d.id}</span>} />
          </div>

          {d.error && d.status !== "DELIVERED" && (
            <p className="mb-5 rounded-[var(--radius-control)] bg-danger-soft px-3 py-2.5 text-[13px] text-[#b3343e]">
              Last error: {d.error}
              {d.status === "PENDING" ? " · it will be tried again." : ""}
            </p>
          )}

          <p className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-muted">Request</p>
          <p className="mb-2 break-all font-mono text-[12.5px] text-ink">
            <span className="font-semibold text-primary">POST</span> {url}
          </p>
          <pre className="max-h-80 overflow-auto rounded-[var(--radius-control)] border border-line bg-porcelain px-3 py-2.5 font-mono text-[12px] leading-5 text-ink">
            {JSON.stringify(d.payload, null, 2)}
          </pre>
          <p className="mt-2 text-[12px] text-muted">
            Sent with the headers <code className="font-mono">X-Webhook-Id</code>, <code className="font-mono">X-Webhook-Event</code>,{" "}
            <code className="font-mono">X-Webhook-Timestamp</code> and <code className="font-mono">X-Webhook-Signature</code>.
          </p>
        </>
      )}
    </Modal>
  );
}
