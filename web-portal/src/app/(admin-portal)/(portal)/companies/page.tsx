"use client";

import { useMemo, useState } from "react";
import { Building2, Info, Lock, PencilLine, Plus, Power, RefreshCw } from "lucide-react";

import { PageHeader } from "@/components/shared/layout/PageHeader";
import { Badge, Button, Card, EmptyState, Pagination, SearchInput, Table, Tabs, Td, Th, Tr } from "@/components/shared/ui";
import { ActiveBadge } from "@/components/shared/ui/status";
import { errorNotice, LoadState, PageNotice, type Notice } from "@/components/admin-portal/PageNotice";
import { CompanyStatusModal, CreateCompanyModal, RenameCompanyModal } from "@/components/admin-portal/companies/CompanyModals";
import { createCompany, listCompanies, renameCompany, setCompanyActive } from "@/lib/admin-portal/companies";
import { useCurrentAdmin } from "@/lib/admin-portal/session";
import type { CreateCompanyRequest } from "@/lib/api";
import { fmtDateOfIso, fmtRole } from "@/lib/format";
import { useAsync } from "@/lib/use-async";
import { cn } from "@/lib/cn";
import type { Company } from "@/lib/types";

type Tab = "ACTIVE" | "INACTIVE" | "ALL";
const PAGE = 10;

/** W23 — Companies (BRD 10.4, ORG-01). Super Admin of the default company only. */
export default function CompaniesPage() {
  const admin = useCurrentAdmin();
  const allowed = admin.role === "SUPER_ADMIN";

  const { data, error, loading, reload } = useAsync(() => (allowed ? listCompanies() : Promise.resolve([])), [allowed]);
  const [tab, setTab] = useState<Tab>("ALL");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState<Notice>(null);
  const [creating, setCreating] = useState(0);
  const [renaming, setRenaming] = useState<Company | null>(null);
  const [toggling, setToggling] = useState<Company | null>(null);
  const [busy, setBusy] = useState(false);

  const companies = useMemo(() => data ?? [], [data]);
  const counts = {
    ACTIVE: companies.filter((c) => c.isActive).length,
    INACTIVE: companies.filter((c) => !c.isActive).length,
    ALL: companies.length,
  };
  const rows = companies
    .filter((c) => tab === "ALL" || (tab === "ACTIVE") === c.isActive)
    .filter((c) => !query || `${c.code} ${c.name}`.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => Number(b.isDefault) - Number(a.isDefault) || a.name.localeCompare(b.name));
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / PAGE)));
  const shown = rows.slice((current - 1) * PAGE, current * PAGE);

  const onCreate = async (body: CreateCompanyRequest) => {
    const c = await createCompany(body);
    setCreating(0);
    setNotice({ tone: "success", text: `${c.name} (${c.code}) was created. ${body.super_admin.full_name} can now sign in as its Super Admin and set up sites, shifts, departments and people.` });
    reload();
  };

  const onRename = async (c: Company, name: string) => {
    await renameCompany(c.id, name);
    setRenaming(null);
    setNotice({ tone: "success", text: `${c.code} is now called ${name}.` });
    reload();
  };

  const onToggle = async (c: Company) => {
    setBusy(true);
    try {
      await setCompanyActive(c.id, !c.isActive);
      setNotice({ tone: "success", text: `${c.name} was ${c.isActive ? "deactivated" : "activated"}.` });
      reload();
    } catch (e) {
      setNotice(errorNotice(e));
    } finally {
      setBusy(false);
      setToggling(null);
    }
  };

  const header = (
    <PageHeader
      title="Companies"
      subtitle="Run several companies on one system; each person sees only their own company"
      breadcrumbs={[{ label: "Companies" }]}
      actions={
        allowed && (
          <Button onClick={() => setCreating((n) => n + 1)}>
            <Plus size={16} /> New company
          </Button>
        )
      }
    />
  );

  if (!allowed) {
    return (
      <>
        {header}
        <Card className="flex flex-col items-center gap-3 px-6 py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-warning-soft text-warning">
            <Lock size={22} />
          </span>
          <p className="text-[15px] font-semibold text-ink">Only the Super Admin of the default company can manage companies</p>
          <p className="max-w-md text-[13px] text-muted">
            You are signed in as <span className="font-medium text-ink">{admin.name}</span> ({fmtRole(admin.role)}).
          </p>
        </Card>
      </>
    );
  }

  return (
    <>
      {header}

      <div className="mb-6 flex items-start gap-3 rounded-[var(--radius-card)] border border-primary/25 bg-primary-soft px-4 py-3 text-[13.5px] text-navy">
        <Info size={18} className="mt-0.5 shrink-0" />
        <span>
          Site, shift, department, holiday and leave type names only need to be unique within a company; employee code, phone and email are unique across all companies.
          Settings are shared by all companies. The default company can&apos;t be deactivated.
        </span>
      </div>

      <PageNotice notice={notice} onDismiss={() => setNotice(null)} />

      {!data ? (
        <LoadState loading={loading} error={error} onRetry={reload} label="companies" />
      ) : (
        <Card>
          <div className="flex flex-wrap items-end justify-between gap-3 px-4 pt-3">
            <Tabs
              value={tab}
              onChange={(t) => {
                setTab(t);
                setPage(1);
              }}
              tabs={[
                { value: "ALL", label: "All", count: counts.ALL },
                { value: "ACTIVE", label: "Active", count: counts.ACTIVE },
                { value: "INACTIVE", label: "Inactive", count: counts.INACTIVE },
              ]}
            />
            <div className="mb-2 flex items-center gap-2">
              <SearchInput
                value={query}
                onChange={(v) => {
                  setQuery(v);
                  setPage(1);
                }}
                placeholder="Search code or name"
                className="w-64"
              />
              <Button variant="secondary" onClick={reload} disabled={loading} aria-label="Refresh">
                <RefreshCw size={15} className={cn(loading && "animate-spin")} />
              </Button>
            </div>
          </div>

          {shown.length === 0 ? (
            <EmptyState icon={<Building2 size={26} />} title="No companies" text={query ? "No company matches this search." : "Nothing in this tab."} />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Code</Th>
                  <Th>Name</Th>
                  <Th className="text-right">People</Th>
                  <Th>Default</Th>
                  <Th>Status</Th>
                  <Th>Created</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {shown.map((c) => (
                  <Tr key={c.id}>
                    <Td className="font-semibold text-ink">{c.code}</Td>
                    <Td className="text-ink">{c.name}</Td>
                    <Td className="text-right tabular-nums">{c.people === null ? "–" : c.people.toLocaleString("en-IN")}</Td>
                    <Td>{c.isDefault ? <Badge tone="navy">Default</Badge> : <span className="text-subtle">–</span>}</Td>
                    <Td>
                      <ActiveBadge active={c.isActive} />
                    </Td>
                    <Td className="whitespace-nowrap">{fmtDateOfIso(c.createdAt)}</Td>
                    <Td className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => setRenaming(c)}>
                          <PencilLine size={14} /> Rename
                        </Button>
                        <span title={c.isDefault ? "The default company can't be deactivated" : undefined}>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={c.isDefault}
                            onClick={() => setToggling(c)}
                            className={cn(c.isActive ? "text-danger" : "text-success", "disabled:opacity-40")}
                          >
                            <Power size={14} /> {c.isActive ? "Deactivate" : "Activate"}
                          </Button>
                        </span>
                      </div>
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          )}
          <Pagination page={current} pageSize={PAGE} total={rows.length} onPage={setPage} />
        </Card>
      )}

      <CreateCompanyModal key={`create-${creating}`} open={creating > 0} onClose={() => setCreating(0)} onSave={onCreate} />
      <RenameCompanyModal key={renaming?.id ?? "rename"} company={renaming} onClose={() => setRenaming(null)} onSave={onRename} />
      <CompanyStatusModal company={toggling} busy={busy} onClose={() => setToggling(null)} onConfirm={(c) => void onToggle(c)} />
    </>
  );
}
