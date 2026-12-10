"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, History, KeyRound, Pause, Pencil, Play, ShieldAlert, Webhook as WebhookIcon } from "lucide-react";

import { useWebhookActions } from "@/components/admin-portal/integrations/useWebhookActions";
import { WebhookDeliveryModal } from "@/components/admin-portal/integrations/WebhookDeliveryModal";
import { MAX_DELIVERY_ATTEMPTS, shortUrl, WEBHOOK_EVENTS } from "@/components/admin-portal/integrations/webhook-utils";
import { LoadState, PageNotice, type Notice } from "@/components/admin-portal/PageNotice";
import { PageHeader } from "@/components/shared/layout/PageHeader";
import { Badge, Button, Card, CardHeader, EmptyState, FilterBar, KeyValue, LinkButton, Pagination, Segmented, Table, Td, Th, Tr } from "@/components/shared/ui";
import { DeliveryResultBadge, WebhookStatusBadge } from "@/components/shared/ui/status";
import { getWebhook, listDeliveries } from "@/lib/admin-portal/webhooks";
import { useCurrentAdmin } from "@/lib/admin-portal/session";
import { fmtDateOfIso, fmtDateTime } from "@/lib/format";
import type { WebhookDelivery, WebhookDeliveryStatus } from "@/lib/types";
import { useAsync } from "@/lib/use-async";

const PAGE_SIZE = 20;
type ResultFilter = "all" | WebhookDeliveryStatus;

/** One webhook: its settings, signing secret and delivery log. Super Admin only. */
export default function WebhookDetailPage() {
  const admin = useCurrentAdmin();
  if (admin.role !== "SUPER_ADMIN") {
    return (
      <>
        <PageHeader title="Webhook" breadcrumbs={[{ label: "Integrations" }, { label: "Webhooks", href: "/integrations/webhooks" }]} />
        <Card>
          <EmptyState icon={<ShieldAlert size={28} />} title="Super Admin only" text="Only a Super Admin can view and manage webhooks." />
        </Card>
      </>
    );
  }
  return <WebhookDetail />;
}

function WebhookDetail() {
  const { id } = useParams<{ id: string }>();
  const hook = useAsync(() => getWebhook(id), [id]);
  const [notice, setNotice] = useState<Notice>(null);
  const [result, setResult] = useState<ResultFilter>("all");
  const [page, setPage] = useState(1);
  const log = useAsync(() => listDeliveries(id, { page, limit: PAGE_SIZE, status: result === "all" ? undefined : result }), [id, page, result]);
  const [viewing, setViewing] = useState<WebhookDelivery | null>(null);

  const actions = useWebhookActions({
    onChanged: () => {
      hook.reload();
      log.reload();
    },
    onNotice: setNotice,
  });

  const crumbs = [{ label: "Integrations" }, { label: "Webhooks", href: "/integrations/webhooks" }];
  const w = hook.data;
  if (!w) {
    if (hook.loading || hook.error) {
      return (
        <>
          <PageHeader title="Webhook" breadcrumbs={[...crumbs, { label: "…" }]} />
          <LoadState loading={hook.loading} error={hook.error} onRetry={hook.reload} label="the webhook" />
        </>
      );
    }
    return (
      <>
        <PageHeader title="Webhook not found" breadcrumbs={[...crumbs, { label: "Not found" }]} />
        <Card>
          <EmptyState icon={<WebhookIcon size={28} />} title="This webhook does not exist" text="Check the link, or open it from the webhooks list." />
          <div className="flex justify-center pb-10">
            <LinkButton href="/integrations/webhooks" variant="secondary">
              <ArrowLeft size={16} /> Back to webhooks
            </LinkButton>
          </div>
        </Card>
      </>
    );
  }

  const showResult = (v: ResultFilter) => {
    setResult(v);
    setPage(1);
  };

  return (
    <>
      <PageHeader
        title="Webhook"
        subtitle={<span className="break-all font-mono text-[13px]">{w.url}</span>}
        breadcrumbs={[...crumbs, { label: shortUrl(w.url).split("/")[0] }]}
        actions={
          <>
            <Button variant="secondary" onClick={() => actions.edit(w)}>
              <Pencil size={16} /> Edit
            </Button>
            <Button variant="secondary" onClick={() => actions.toggle(w)}>
              {w.isActive ? <Pause size={16} /> : <Play size={16} />} {w.isActive ? "Pause" : "Resume"}
            </Button>
          </>
        }
      />

      <PageNotice notice={notice} onDismiss={() => setNotice(null)} />

      <div className="mb-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <Card>
          <CardHeader title="Events" subtitle={`${w.events.length} of ${WEBHOOK_EVENTS.length} events are sent to this address`} />
          <div className="flex flex-wrap gap-1.5 px-5 py-4">
            {w.events.map((e) => (
              <Badge key={e} tone={w.isActive ? "blue" : "grey"}><span className="font-mono">{e}</span></Badge>
            ))}
          </div>
          {!w.isActive && <p className="px-5 pb-4 text-[13px] text-[#a86a10]">Paused: no events are sent until you resume it.</p>}
        </Card>

        <Card>
          <div className="px-4 py-1">
            <KeyValue label="Status" value={<WebhookStatusBadge active={w.isActive} />} />
            <KeyValue
              label="Signing secret"
              value={
                <span className="flex items-center gap-2">
                  <span className="text-muted">Hidden</span>
                  <button type="button" onClick={() => actions.askRotate(w)} className="inline-flex items-center gap-1 text-[12.5px] font-medium text-primary hover:underline">
                    <KeyRound size={13} /> Rotate
                  </button>
                </span>
              }
            />
            <KeyValue label="Created" value={fmtDateOfIso(w.createdAt)} />
            <KeyValue label="Failed" value={w.failures ? <Badge tone="red">{w.failures}</Badge> : <span className="text-muted">None</span>} />
            <KeyValue label="Being retried" value={w.pending ? <Badge tone="amber">{w.pending}</Badge> : <span className="text-muted">None</span>} />
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Delivery log"
          subtitle={`Each event sent to this address. A delivery that doesn't get a 2xx answer is tried up to ${MAX_DELIVERY_ATTEMPTS} times.`}
          icon={<History size={18} />}
        />
        <FilterBar>
          <Segmented
            value={result}
            onChange={showResult}
            options={[
              { value: "all", label: "All" },
              { value: "DELIVERED", label: "Delivered" },
              { value: "FAILED", label: `Failed (${w.failures})` },
              { value: "PENDING", label: `Retrying (${w.pending})` },
            ]}
          />
        </FilterBar>
        {!log.data ? (
          <div className="p-5">
            <LoadState loading={log.loading} error={log.error} onRetry={log.reload} label="the delivery log" />
          </div>
        ) : (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>Time</Th>
                  <Th>Event</Th>
                  <Th>Result</Th>
                  <Th>Attempts</Th>
                  <Th>Last error</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {log.data.rows.length === 0 ? (
                  <tr>
                    <Td colSpan={6}>
                      <EmptyState
                        icon={<History size={28} />}
                        title={result === "all" ? "Nothing sent yet" : "No deliveries match"}
                        text={result === "all" ? "Deliveries appear here when one of the chosen events happens." : "Choose another filter."}
                      />
                    </Td>
                  </tr>
                ) : (
                  log.data.rows.map((d) => (
                    <Tr key={d.id}>
                      <Td className="whitespace-nowrap">{fmtDateTime(d.createdAt)}</Td>
                      <Td>
                        <span className="font-mono text-[12.5px]">{d.event}</span>
                      </Td>
                      <Td>
                        <DeliveryResultBadge status={d.status} httpStatus={d.httpStatus} />
                      </Td>
                      <Td>{d.attempts > 1 ? <Badge tone={d.status === "DELIVERED" ? "amber" : "red"}>{d.attempts}</Badge> : <span className="text-muted">{d.attempts}</span>}</Td>
                      <Td>
                        {d.error && d.status !== "DELIVERED" ? (
                          <span className="block max-w-[260px] truncate text-[12.5px] text-muted" title={d.error}>{d.error}</span>
                        ) : (
                          <span className="text-subtle">–</span>
                        )}
                      </Td>
                      <Td className="text-right">
                        <button type="button" onClick={() => setViewing(d)} className="text-[13px] font-medium text-primary hover:underline">
                          View
                        </button>
                      </Td>
                    </Tr>
                  ))
                )}
              </tbody>
            </Table>
            <Pagination page={page} pageSize={PAGE_SIZE} total={log.data.total} onPage={setPage} />
          </>
        )}
      </Card>

      <WebhookDeliveryModal delivery={viewing} url={w.url} onClose={() => setViewing(null)} />
      {actions.modals}
    </>
  );
}
