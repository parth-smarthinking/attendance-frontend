"use client";

import { Badge, KeyValue, Modal } from "@/components/shared/ui";
import { DeliveryResultBadge } from "@/components/shared/ui/status";
import { fmtDateTime } from "@/lib/format";
import type { WebhookDelivery } from "@/lib/types";

import { fmtDuration } from "./webhook-utils";

/** W20 — one delivery: what was sent and what came back. */
export function WebhookDeliveryModal({ delivery, url, onClose }: { delivery: WebhookDelivery | null; url: string; onClose: () => void }) {
  const d = delivery;
  return (
    <Modal open={!!d} onClose={onClose} title="Delivery details" subtitle={d ? `${d.event} · ${fmtDateTime(d.at)}` : undefined} width={720}>
      {d && (
        <>
          <div className="mb-5 grid gap-x-6 rounded-[var(--radius-control)] border border-line px-4 py-1 sm:grid-cols-2">
            <KeyValue label="Result" value={<DeliveryResultBadge success={d.success} httpStatus={d.httpStatus} />} />
            <KeyValue label="Response time" value={fmtDuration(d.durationMs)} />
            <KeyValue label="Attempts" value={d.attempts > 1 ? <Badge tone={d.success ? "amber" : "red"}>{d.attempts}</Badge> : d.attempts} />
            <KeyValue label="Delivery ID" value={<span className="font-mono text-[12px]">{d.id}</span>} />
          </div>

          {d.error && <p className="mb-5 rounded-[var(--radius-control)] bg-danger-soft px-3 py-2.5 text-[13px] text-[#b3343e]">{d.error}{d.attempts > 1 ? ` (after ${d.attempts} attempts)` : ""}.</p>}

          <Section title="Request">
            <p className="mb-2 break-all font-mono text-[12.5px] text-ink">
              <span className="font-semibold text-primary">POST</span> {url}
            </p>
            <Code>{Object.entries(d.requestHeaders).map(([k, v]) => `${k}: ${v}`).join("\n")}</Code>
            <Code className="mt-2">{d.requestBody}</Code>
          </Section>

          <Section title="Response">
            {d.responseBody === null ? (
              <p className="text-[13px] text-muted">No response was received.</p>
            ) : (
              <>
                <p className="mb-2 font-mono text-[12.5px] text-ink">HTTP {d.httpStatus}</p>
                <Code>{pretty(d.responseBody)}</Code>
              </>
            )}
          </Section>
        </>
      )}
    </Modal>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-5 last:mb-0">
      <p className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-muted">{title}</p>
      {children}
    </div>
  );
}

function Code({ children, className = "" }: { children: string; className?: string }) {
  return (
    <pre className={`max-h-72 overflow-auto rounded-[var(--radius-control)] border border-line bg-porcelain px-3 py-2.5 font-mono text-[12px] leading-5 text-ink ${className}`}>
      {children}
    </pre>
  );
}

const pretty = (body: string) => {
  try {
    return JSON.stringify(JSON.parse(body), null, 2);
  } catch {
    return body;
  }
};
