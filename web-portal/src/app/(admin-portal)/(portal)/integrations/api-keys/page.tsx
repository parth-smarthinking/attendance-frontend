"use client";

import { useMemo, useState } from "react";
import { Ban, KeyRound, Plus, ShieldAlert } from "lucide-react";

import { ApiKeyCreatedModal } from "@/components/admin-portal/integrations/ApiKeyCreatedModal";
import { ApiKeyFormModal, type ApiKeyInput } from "@/components/admin-portal/integrations/ApiKeyFormModal";
import { ApiKeyRevokeModal } from "@/components/admin-portal/integrations/ApiKeyRevokeModal";
import { daysUntil, maskKey, scopeLabel } from "@/components/admin-portal/integrations/api-key-utils";
import { errorNotice, LoadState, PageNotice, type Notice } from "@/components/admin-portal/PageNotice";
import { PageHeader } from "@/components/shared/layout/PageHeader";
import { Badge, Button, Card, EmptyState, FilterBar, IconButton, SearchInput, Select, Table, Td, Th, Tr } from "@/components/shared/ui";
import { ApiKeyStatusBadge } from "@/components/shared/ui/status";
import { createApiKey, listApiKeys, revokeApiKey } from "@/lib/admin-portal/api-keys";
import { getCurrentAdmin, useCurrentAdmin } from "@/lib/admin-portal/session";
import { fmtDateOfIso, fmtDateTime } from "@/lib/format";
import type { ApiKey } from "@/lib/types";
import { useAsync } from "@/lib/use-async";

/** W19 — Integrations: API keys for payroll and HRMS systems. The full key is shown once. Super Admin only. */
export default function ApiKeysPage() {
  const admin = useCurrentAdmin();
  if (admin.role !== "SUPER_ADMIN") {
    return (
      <>
        <PageHeader title="API keys" breadcrumbs={[{ label: "Integrations" }, { label: "API keys" }]} />
        <Card>
          <EmptyState icon={<ShieldAlert size={28} />} title="Super Admin only" text="Only a Super Admin can view and manage API keys." />
        </Card>
      </>
    );
  }
  return <ApiKeys />;
}

function ApiKeys() {
  const { data, error, loading, reload } = useAsync(listApiKeys, []);
  const list = useMemo(() => data ?? [], [data]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState<{ apiKey: ApiKey; key: string } | null>(null);
  const [revoking, setRevoking] = useState<ApiKey | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  const rows = list.filter((k) => {
    const q = query.trim().toLowerCase();
    return (!q || `${k.name} ${k.prefix}`.toLowerCase().includes(q)) && (!status || k.status === status);
  });
  const activeCount = list.filter((k) => k.status === "ACTIVE").length;

  const by = () => {
    const a = getCurrentAdmin();
    return { id: a.id, name: a.name };
  };

  /** POST /api-keys. Errors are shown in the popup. */
  const create = async (input: ApiKeyInput) => {
    const res = await createApiKey(input, by());
    setCreating(false);
    setCreated(res);
    reload();
  };

  /** POST /api-keys/:id/revoke */
  const revoke = async (reason: string) => {
    if (!revoking) return;
    setBusy(true);
    try {
      await revokeApiKey(revoking.id, reason, by());
      setNotice({ tone: "success", text: `API key "${revoking.name}" was revoked.` });
      reload();
    } catch (e) {
      setNotice(errorNotice(e, "Couldn't revoke the API key."));
    } finally {
      setBusy(false);
      setRevoking(null);
    }
  };

  return (
    <>
      <PageHeader
        title="API keys"
        subtitle="Keys that payroll and HRMS systems use to read attendance data"
        breadcrumbs={[{ label: "Integrations" }, { label: "API keys" }]}
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus size={16} /> Create API key
          </Button>
        }
      />

      <PageNotice notice={notice} onDismiss={() => setNotice(null)} />

      {!data ? (
        <LoadState loading={loading} error={error} onRetry={reload} label="API keys" />
      ) : (
        <Card>
          <FilterBar>
            <SearchInput value={query} onChange={setQuery} placeholder="Search name or key" className="w-64" />
            <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-36" aria-label="Status">
              <option value="">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="REVOKED">Revoked</option>
              <option value="EXPIRED">Expired</option>
            </Select>
          </FilterBar>
          <Table>
            <thead>
              <tr>
                <Th>Name</Th>
                <Th>Key</Th>
                <Th>Permissions</Th>
                <Th>Created</Th>
                <Th>Last used</Th>
                <Th>Status</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <Td colSpan={7}>
                    <EmptyState
                      icon={<KeyRound size={28} />}
                      title={list.length ? "No API keys found" : "No API keys yet"}
                      text={list.length ? "Adjust the filters." : "Create a key for each payroll or HRMS system that needs attendance data."}
                    />
                  </Td>
                </tr>
              ) : (
                rows.map((k) => (
                  <Tr key={k.id} className={k.status === "ACTIVE" ? undefined : "text-muted"}>
                    <Td className="font-medium text-ink">{k.name}</Td>
                    <Td className="whitespace-nowrap font-mono text-[12.5px] text-muted">{maskKey(k.prefix)}</Td>
                    <Td>
                      <span className="flex max-w-[280px] flex-wrap gap-1">
                        {k.scopes.map((s) => (
                          <Badge key={s} tone={k.status === "ACTIVE" ? "blue" : "grey"}>{scopeLabel(s)}</Badge>
                        ))}
                      </span>
                    </Td>
                    <Td className="whitespace-nowrap">
                      <span className="block">{fmtDateOfIso(k.createdAt)}</span>
                      <span className="block text-[12px] text-muted">by {k.createdBy ?? "–"}</span>
                    </Td>
                    <Td className="whitespace-nowrap">{k.lastUsedAt ? fmtDateTime(k.lastUsedAt) : <span className="text-subtle">Never</span>}</Td>
                    <Td className="whitespace-nowrap">
                      <ApiKeyStatusBadge status={k.status} />
                      <StatusNote k={k} />
                    </Td>
                    <Td className="text-right">
                      {k.status === "ACTIVE" ? (
                        <IconButton aria-label="Revoke" title="Revoke" onClick={() => setRevoking(k)} className="h-8 w-8 hover:text-danger">
                          <Ban size={16} />
                        </IconButton>
                      ) : (
                        <span className="text-subtle">–</span>
                      )}
                    </Td>
                  </Tr>
                ))
              )}
            </tbody>
          </Table>
          <div className="px-4 py-3 text-[13px] text-muted">
            {rows.length} of {list.length} keys · {activeCount} active
          </div>
        </Card>
      )}

      <ApiKeyFormModal open={creating} onClose={() => setCreating(false)} onCreate={create} />
      <ApiKeyCreatedModal created={created} onClose={() => setCreated(null)} />
      <ApiKeyRevokeModal apiKey={revoking} onClose={() => setRevoking(null)} onConfirm={revoke} busy={busy} />
    </>
  );
}

/** Expiry for active keys, who revoked and why for revoked ones. */
function StatusNote({ k }: { k: ApiKey }) {
  if (k.status === "REVOKED") {
    return (
      <span className="mt-1 block max-w-[220px] whitespace-normal text-[12px] text-muted" title={k.revokeReason ?? undefined}>
        {fmtDateOfIso(k.revokedAt)} by {k.revokedBy ?? "–"}
        {k.revokeReason && <span className="block truncate">“{k.revokeReason}”</span>}
      </span>
    );
  }
  if (!k.expiresAt) return k.status === "ACTIVE" ? <span className="mt-1 block text-[12px] text-muted">No expiry</span> : null;
  const days = daysUntil(k.expiresAt);
  const soon = k.status === "ACTIVE" && days <= 30;
  return (
    <span className={`mt-1 block text-[12px] ${soon ? "font-medium text-[#a86a10]" : "text-muted"}`}>
      {k.status === "EXPIRED" ? "Expired" : "Expires"} {fmtDateOfIso(k.expiresAt)}
      {soon && ` · in ${days} day${days === 1 ? "" : "s"}`}
    </span>
  );
}
