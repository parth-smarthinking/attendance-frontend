"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { LoaderCircle, Pause, Pencil, Play, Plus, Send, ShieldAlert, Trash2, Webhook as WebhookIcon } from "lucide-react";

import { useWebhookActions } from "@/components/admin-portal/integrations/useWebhookActions";
import { shortUrl } from "@/components/admin-portal/integrations/webhook-utils";
import { LoadState, PageNotice, type Notice } from "@/components/admin-portal/PageNotice";
import { PageHeader } from "@/components/shared/layout/PageHeader";
import { Badge, Button, Card, EmptyState, FilterBar, IconButton, SearchInput, Select, Table, Td, Th, Tr } from "@/components/shared/ui";
import { DeliveryResultBadge, WebhookStatusBadge } from "@/components/shared/ui/status";
import { listWebhooks } from "@/lib/admin-portal/webhooks";
import { useCurrentAdmin } from "@/lib/admin-portal/session";
import { fmtDateTime } from "@/lib/format";
import { useAsync } from "@/lib/use-async";

/** W20 — Integrations: webhooks (outgoing event subscriptions). Super Admin only. */
export default function WebhooksPage() {
  const admin = useCurrentAdmin();
  if (admin.role !== "SUPER_ADMIN") {
    return (
      <>
        <PageHeader title="Webhooks" breadcrumbs={[{ label: "Integrations" }, { label: "Webhooks" }]} />
        <Card>
          <EmptyState icon={<ShieldAlert size={28} />} title="Super Admin only" text="Only a Super Admin can view and manage webhooks." />
        </Card>
      </>
    );
  }
  return <Webhooks />;
}

function Webhooks() {
  const { data, error, loading, reload } = useAsync(listWebhooks, []);
  const list = useMemo(() => data ?? [], [data]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [notice, setNotice] = useState<Notice>(null);
  const actions = useWebhookActions({ onChanged: reload, onNotice: setNotice });

  const rows = list.filter((w) => {
    const q = query.trim().toLowerCase();
    return (
      (!q || `${w.url} ${w.events.join(" ")}`.toLowerCase().includes(q)) &&
      (!status || (status === "ACTIVE" ? w.isActive : status === "PAUSED" ? !w.isActive : w.lastDelivery && !w.lastDelivery.success))
    );
  });

  return (
    <>
      <PageHeader
        title="Webhooks"
        subtitle="Send events to other systems the moment they happen"
        breadcrumbs={[{ label: "Integrations" }, { label: "Webhooks" }]}
        actions={
          <Button onClick={actions.add}>
            <Plus size={16} /> Add webhook
          </Button>
        }
      />

      <PageNotice notice={notice} onDismiss={() => setNotice(null)} />

      {!data ? (
        <LoadState loading={loading} error={error} onRetry={reload} label="webhooks" />
      ) : (
        <Card>
          <FilterBar>
            <SearchInput value={query} onChange={setQuery} placeholder="Search URL or event" className="w-64" />
            <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-44" aria-label="Status">
              <option value="">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="PAUSED">Paused</option>
              <option value="FAILING">Last delivery failed</option>
            </Select>
          </FilterBar>
          <Table>
            <thead>
              <tr>
                <Th>URL</Th>
                <Th>Events</Th>
                <Th>Status</Th>
                <Th>Last delivery</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <Td colSpan={5}>
                    <EmptyState
                      icon={<WebhookIcon size={28} />}
                      title={list.length ? "No webhooks found" : "No webhooks yet"}
                      text={list.length ? "Adjust the filters." : "Add a webhook to send events such as check-ins or approved leave to another system."}
                    />
                  </Td>
                </tr>
              ) : (
                rows.map((w) => (
                  <Tr key={w.id}>
                    <Td>
                      <Link href={`/integrations/webhooks/${w.id}`} className="block max-w-[340px] truncate font-medium text-ink hover:text-primary" title={w.url}>
                        {shortUrl(w.url)}
                      </Link>
                      <span className="text-[12px] text-muted">View delivery log</span>
                    </Td>
                    <Td>
                      <span className="flex max-w-[320px] flex-wrap gap-1">
                        {w.events.slice(0, 2).map((e) => (
                          <Badge key={e} tone="grey"><span className="font-mono">{e}</span></Badge>
                        ))}
                        {w.events.length > 2 && (
                          <Badge tone="blue">
                            <span title={w.events.slice(2).join(", ")}>+{w.events.length - 2} more</span>
                          </Badge>
                        )}
                      </span>
                    </Td>
                    <Td><WebhookStatusBadge active={w.isActive} /></Td>
                    <Td className="whitespace-nowrap">
                      {w.lastDelivery ? (
                        <>
                          <DeliveryResultBadge success={w.lastDelivery.success} httpStatus={w.lastDelivery.httpStatus} />
                          <span className="mt-1 block text-[12px] text-muted">{fmtDateTime(w.lastDelivery.at)}</span>
                        </>
                      ) : (
                        <span className="text-subtle">Nothing sent yet</span>
                      )}
                    </Td>
                    <Td className="text-right">
                      <span className="inline-flex items-center gap-0.5">
                        <IconButton aria-label="Send test" title="Send test" onClick={() => actions.sendTest(w)} disabled={actions.testing === w.id} className="h-8 w-8">
                          {actions.testing === w.id ? <LoaderCircle size={16} className="animate-spin" /> : <Send size={16} />}
                        </IconButton>
                        <IconButton aria-label="Edit" title="Edit" onClick={() => actions.edit(w)} className="h-8 w-8">
                          <Pencil size={16} />
                        </IconButton>
                        <IconButton
                          aria-label={w.isActive ? "Pause" : "Resume"}
                          title={w.isActive ? "Pause" : "Resume"}
                          onClick={() => actions.toggle(w)}
                          className={w.isActive ? "h-8 w-8 hover:text-warning" : "h-8 w-8 hover:text-success"}
                        >
                          {w.isActive ? <Pause size={16} /> : <Play size={16} />}
                        </IconButton>
                        <IconButton aria-label="Delete" title="Delete" onClick={() => actions.askDelete(w)} className="h-8 w-8 hover:text-danger">
                          <Trash2 size={16} />
                        </IconButton>
                      </span>
                    </Td>
                  </Tr>
                ))
              )}
            </tbody>
          </Table>
          <div className="px-4 py-3 text-[13px] text-muted">
            {rows.length} of {list.length} webhooks · Failed deliveries are retried up to 5 times
          </div>
        </Card>
      )}

      {actions.modals}
    </>
  );
}
