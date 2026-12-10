"use client";

import { useParams, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowLeft, History, KeyRound, LoaderCircle, Pause, Pencil, Play, Send, ShieldAlert, Trash2, Webhook as WebhookIcon } from "lucide-react";

import { useWebhookActions } from "@/components/admin-portal/integrations/useWebhookActions";
import { WebhookDeliveryModal } from "@/components/admin-portal/integrations/WebhookDeliveryModal";
import { fmtDuration, maskSecret, shortUrl, WEBHOOK_EVENTS } from "@/components/admin-portal/integrations/webhook-utils";
import { LoadState, PageNotice, type Notice } from "@/components/admin-portal/PageNotice";
import { PageHeader } from "@/components/shared/layout/PageHeader";
import { Badge, Button, Card, CardHeader, EmptyState, FilterBar, KeyValue, LinkButton, Pagination, Segmented, Select, Table, Td, Th, Tr } from "@/components/shared/ui";
import { DeliveryResultBadge, WebhookStatusBadge } from "@/components/shared/ui/status";
import { getWebhook, listDeliveries } from "@/lib/admin-portal/webhooks";
import { useCurrentAdmin } from "@/lib/admin-portal/session";
import { fmtDateOfIso, fmtDateTime } from "@/lib/format";
import type { WebhookDelivery } from "@/lib/types";
import { useAsync } from "@/lib/use-async";

const PAGE_SIZE = 10;
type ResultFilter = "all" | "ok" | "failed";

/** W20 — one webhook: its settings, signing secret and delivery log. Super Admin only. */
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
  const router = useRouter();
  const hook = useAsync(() => getWebhook(id), [id]);
  const log = useAsync(() => listDeliveries(id), [id]);
  const [notice, setNotice] = useState<Notice>(null);
  const [result, setResult] = useState<ResultFilter>("all");
  const [event, setEvent] = useState("");
  const [page, setPage] = useState(1);
  const [viewing, setViewing] = useState<WebhookDelivery | null>(null);

  const actions = useWebhookActions({
    onChanged: () => {
      hook.reload();
      log.reload();
    },
    onNotice: setNotice,
    onDeleted: () => router.push("/integrations/webhooks"),
  });

  const deliveries = useMemo(() => log.data ?? [], [log.data]);
  const rows = deliveries.filter((d) => (result === "all" || d.success === (result === "ok")) && (!event || d.event === event));
  const failed = deliveries.filter((d) => !d.success).length;
  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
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
        <PageNotice notice={notice} onDismiss={() => setNotice(null)} />
        <Card>
          <EmptyState icon={<WebhookIcon size={28} />} title="This webhook does not exist" text="It may have been deleted." />
          <div className="flex justify-center pb-10">
            <LinkButton href="/integrations/webhooks" variant="secondary">
              <ArrowLeft size={16} /> Back to webhooks
            </LinkButton>
          </div>
        </Card>
      </>
    );
  }

  const filter = (fn: () => void) => {
    fn();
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
            <Button variant="secondary" onClick={() => actions.sendTest(w)} disabled={actions.testing === w.id}>
              {actions.testing === w.id ? <LoaderCircle size={16} className="animate-spin" /> : <Send size={16} />} Send test
            </Button>
            <Button variant="secondary" onClick={() => actions.edit(w)}>
              <Pencil size={16} /> Edit
            </Button>
            <Button variant="secondary" onClick={() => actions.toggle(w)}>
              {w.isActive ? <Pause size={16} /> : <Play size={16} />} {w.isActive ? "Pause" : "Resume"}
            </Button>
            <Button variant="ghost" className="text-danger hover:bg-danger-soft hover:text-danger" onClick={() => actions.askDelete(w)}>
              <Trash2 size={16} /> Delete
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
          {!w.isActive && <p className="px-5 pb-4 text-[13px] text-[#a86a10]">Paused: no events are sent until you resume it. Send test still works.</p>}
        </Card>

        <Card>
          <div className="px-4 py-1">
            <KeyValue label="Status" value={<WebhookStatusBadge active={w.isActive} />} />
            <KeyValue
              label="Signing secret"
              value={
                <span className="flex items-center gap-2">
                  <span className="font-mono text-[12.5px]">{maskSecret(w.secretPrefix)}</span>
                  <button type="button" onClick={() => actions.askRotate(w)} className="inline-flex items-center gap-1 text-[12.5px] font-medium text-primary hover:underline">
                    <KeyRound size={13} /> Rotate
                  </button>
                </span>
              }
            />
            <KeyValue label="Created" value={`${fmtDateOfIso(w.createdAt)} · ${w.createdBy ?? "–"}`} />
            <KeyValue label="Failed (in log)" value={failed ? <Badge tone="red">{failed}</Badge> : <span className="text-muted">None</span>} />
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader title="Delivery log" subtitle="Each event sent to this address. Failed deliveries are retried up to 5 times." icon={<History size={18} />} />
        <FilterBar>
          <Segmented
            value={result}
            onChange={(v) => filter(() => setResult(v))}
            options={[
              { value: "all", label: `All (${deliveries.length})` },
              { value: "ok", label: "Delivered" },
              { value: "failed", label: `Failed (${failed})` },
            ]}
          />
          <Select value={event} onChange={(e) => filter(() => setEvent(e.target.value))} className="w-60" aria-label="Event">
            <option value="">All events</option>
            {[...w.events, "webhook.test"].map((e) => (
              <option key={e} value={e}>{e}</option>
            ))}
          </Select>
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
                  <Th>Response time</Th>
                  <Th>Attempts</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {pageRows.length === 0 ? (
                  <tr>
                    <Td colSpan={6}>
                      <EmptyState
                        icon={<History size={28} />}
                        title={deliveries.length ? "No deliveries match" : "Nothing sent yet"}
                        text={deliveries.length ? "Adjust the filters." : "Use Send test to check the receiving system."}
                      />
                    </Td>
                  </tr>
                ) : (
                  pageRows.map((d) => (
                    <Tr key={d.id}>
                      <Td className="whitespace-nowrap">{fmtDateTime(d.at)}</Td>
                      <Td>
                        <span className="font-mono text-[12.5px]">{d.event}</span>
                        {d.event === "webhook.test" && <Badge tone="purple" className="ml-2">Test</Badge>}
                      </Td>
                      <Td>
                        <DeliveryResultBadge success={d.success} httpStatus={d.httpStatus} />
                      </Td>
                      <Td className={d.durationMs >= 10_000 ? "text-danger" : "text-muted"}>{fmtDuration(d.durationMs)}</Td>
                      <Td>{d.attempts > 1 ? <Badge tone={d.success ? "amber" : "red"}>{d.attempts}</Badge> : <span className="text-muted">1</span>}</Td>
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
            <Pagination page={page} pageSize={PAGE_SIZE} total={rows.length} onPage={setPage} />
          </>
        )}
      </Card>

      <WebhookDeliveryModal delivery={viewing} url={w.url} onClose={() => setViewing(null)} />
      {actions.modals}
    </>
  );
}
