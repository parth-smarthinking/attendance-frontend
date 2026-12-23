"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Download, Eye, Pencil, Plus, Power, Upload, UsersRound } from "lucide-react";

import { PageHeader } from "@/components/shared/layout/PageHeader";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  IconButton,
  LinkButton,
  Pagination,
  PersonCell,
  SearchInput,
  Select,
  Table,
  Tabs,
  Td,
  Th,
  Tr,
} from "@/components/shared/ui";
import { ActiveBadge, DeviceBadge } from "@/components/shared/ui/status";
import { SortTh, nextSort, type SortDir } from "@/components/admin-portal/users/SortTh";
import { UserStatusModal } from "@/components/admin-portal/users/UserStatusModal";
import { fmtDateTime, fmtRole } from "@/lib/format";
import { errorNotice, LoadState, PageNotice, type Notice } from "@/components/admin-portal/PageNotice";
import { activateUser, deactivateUser, downloadFile, listUsers, type UserRow } from "@/lib/admin-portal/api";
import { useRefData } from "@/lib/admin-portal/ref-data";
import { useAsync } from "@/lib/use-async";
import type { Role } from "@/lib/types";
import { useDeptScope } from "@/lib/admin-portal/dept-scope";
import { listGroups } from "@/lib/admin-portal/groups";
import { useCurrentAdmin } from "@/lib/admin-portal/session";

type User = UserRow;

type RoleTab = "all" | "employees" | "admins";
type SortKey = "code" | "name" | "department" | "lastLogin";

const TAB_ROLES: Record<RoleTab, Role[] | null> = {
  all: null,
  employees: ["EMPLOYEE"],
  admins: ["ADMIN", "SUPER_ADMIN"],
};

const ROLE_TONE: Record<Role, "navy" | "blue" | "purple" | "grey"> = {
  SUPER_ADMIN: "navy",
  ADMIN: "blue",
  EMPLOYEE: "grey",
};

/** W7 — Users list. */
export default function UsersPage() {
  const { data, error, loading, reload } = useAsync(listUsers, []);
  const list = useMemo(() => data ?? [], [data]);
  const { departments, sites } = useRefData();
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<RoleTab>("all");
  const [status, setStatus] = useState("");
  const [deptId, setDeptId] = useDeptScope(); // shared with the top-bar department filter
  const [siteId, setSiteId] = useState("");
  const [managerId, setManagerId] = useState("");
  const [groupId, setGroupId] = useState("");
  const { data: groups } = useAsync(listGroups, []);
  const isSuperAdmin = useCurrentAdmin().role === "SUPER_ADMIN";
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: "code", dir: "asc" });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [confirm, setConfirm] = useState<User | null>(null);
  const [notice, setNotice] = useState<Notice>(null);

  const managers = useMemo(() => list.filter((u) => u.role === "ADMIN"), [list]);

  const base = list.filter(
    (u) =>
      (!status || u.status === status) &&
      (!deptId || u.departmentId === deptId) &&
      (!siteId || u.siteIds.includes(siteId)) &&
      (!managerId || u.managerId === managerId) &&
      (!groupId || u.groupId === groupId) &&
      (!query || `${u.fullName} ${u.employeeCode} ${u.phone} ${u.email ?? ""}`.toLowerCase().includes(query.toLowerCase())),
  );
  const tabCount = (t: RoleTab) => base.filter((u) => !TAB_ROLES[t] || TAB_ROLES[t]!.includes(u.role)).length;

  const rows = base
    .filter((u) => !TAB_ROLES[tab] || TAB_ROLES[tab]!.includes(u.role))
    .sort((a, b) => {
      const val = (u: User) =>
        sort.key === "code" ? u.employeeCode : sort.key === "name" ? u.fullName : sort.key === "department" ? (u.departmentName ?? "") : (u.lastLoginAt ?? "");
      const r = val(a).localeCompare(val(b));
      return sort.dir === "asc" ? r : -r;
    });
  const pageRows = rows.slice((page - 1) * pageSize, page * pageSize);

  const reset = <T,>(fn: (v: T) => void) => (v: T) => {
    fn(v);
    setPage(1);
  };
  const onSort = (k: SortKey) => setSort(nextSort(sort, k));

  const toggleStatus = async (u: User) => {
    const activate = u.status !== "ACTIVE";
    setBusy(true);
    try {
      await (activate ? activateUser(u.id) : deactivateUser(u.id));
      setNotice({ tone: "success", text: `${u.fullName} was ${activate ? "activated" : "deactivated"}.` });
      reload();
    } catch (e) {
      setNotice(errorNotice(e, "Couldn't change the user's status."));
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  };

  const exportList = async () => {
    try {
      await downloadFile("/users/export", "users.xlsx", {
        status: status || undefined,
        department_id: deptId || undefined,
        site_id: siteId || undefined,
        manager_id: managerId || undefined,
        group_id: groupId || undefined,
        role: TAB_ROLES[tab]?.length === 1 ? TAB_ROLES[tab]![0] : undefined,
        search: query || undefined,
      });
    } catch (e) {
      setNotice(errorNotice(e, "Couldn't export the users."));
    }
  };

  const hasFilters = status || deptId || siteId || managerId || groupId || query;

  return (
    <>
      <PageHeader
        title="Users"
        subtitle={isSuperAdmin ? "Admins and the employees who work under them" : "The employees who work under you"}
        breadcrumbs={[{ label: "Users" }]}
        actions={
          <>
            <Button variant="secondary" onClick={exportList}>
              <Download size={16} /> Export
            </Button>
            <LinkButton href="/users/import" variant="secondary">
              <Upload size={16} /> Bulk import
            </LinkButton>
            <LinkButton href="/users/new">
              <Plus size={16} /> Add user
            </LinkButton>
          </>
        }
      />

      <Tabs
        className="mb-5"
        value={tab}
        onChange={reset(setTab)}
        tabs={[
          { value: "all", label: "Everyone", count: tabCount("all") },
          { value: "employees", label: "Employees", count: tabCount("employees") },
          { value: "admins", label: "Admins", count: tabCount("admins") },
        ]}
      />

      <div className="mb-5 grid grid-cols-2 items-center gap-3 sm:flex sm:flex-wrap">
        <Select value={status} onChange={(e) => reset(setStatus)(e.target.value)} className="w-full sm:w-40">
          <option value="">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </Select>
        <Select value={deptId} onChange={(e) => reset(setDeptId)(e.target.value)} className="w-full sm:w-48">
          <option value="">All departments</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </Select>
        <Select value={siteId} onChange={(e) => reset(setSiteId)(e.target.value)} className="w-full sm:w-48">
          <option value="">All sites</option>
          {sites.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </Select>
        {isSuperAdmin && (
          <Select value={managerId} onChange={(e) => reset(setManagerId)(e.target.value)} className="w-full sm:w-48" aria-label="Works under">
            <option value="">Under any admin</option>
            {managers.map((m) => (
              <option key={m.id} value={m.id}>{m.fullName}</option>
            ))}
          </Select>
        )}
        <Select value={groupId} onChange={(e) => reset(setGroupId)(e.target.value)} className="w-full sm:w-44" aria-label="Group">
          <option value="">All groups</option>
          {(groups ?? []).map((g) => (
            <option key={g.id} value={g.id}>{isSuperAdmin ? `${g.name} · ${g.owner.fullName}` : g.name}</option>
          ))}
        </Select>
        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setStatus("");
              setDeptId("");
              setSiteId("");
              setManagerId("");
              setGroupId("");
              setQuery("");
              setPage(1);
            }}
          >
            Clear filters
          </Button>
        )}
        <SearchInput value={query} onChange={reset(setQuery)} placeholder="Find people" className="col-span-2 w-full sm:ml-auto sm:w-64" />
      </div>

      <PageNotice notice={notice} onDismiss={() => setNotice(null)} />

      {!data ? (
        <LoadState loading={loading} error={error} onRetry={reload} label="users" />
      ) : (

      <Card>
        <Table>
          <thead>
            <tr>
              <SortTh k="name" sort={sort} onSort={onSort}>Name</SortTh>
              <SortTh k="code" sort={sort} onSort={onSort}>Employee code</SortTh>
              <Th>Phone</Th>
              <Th>Email</Th>
              <Th>Role</Th>
              <SortTh k="department" sort={sort} onSort={onSort}>Department</SortTh>
              <Th>Works under</Th>
              <Th>Group</Th>
              <Th>Sites</Th>
              <Th>Shift</Th>
              <Th>Device</Th>
              <Th>Status</Th>
              <SortTh k="lastLogin" sort={sort} onSort={onSort}>Last login</SortTh>
              <Th className="text-right">Actions</Th>
            </tr>
          </thead>
          <tbody>
            {pageRows.map((u) => {
              const siteIds = [u.primarySiteId, ...u.siteIds.filter((s) => s !== u.primarySiteId)].filter(Boolean);
              return (
                <Tr key={u.id}>
                  <Td>
                    <PersonCell name={u.fullName} sub={u.designation} href={`/users/${u.id}`} />
                  </Td>
                  <Td className="font-medium">{u.employeeCode}</Td>
                  <Td className="text-muted">{u.phone}</Td>
                  <Td className="text-muted">{u.email ?? <span className="text-subtle">–</span>}</Td>
                  <Td><Badge tone={ROLE_TONE[u.role]}>{fmtRole(u.role)}</Badge></Td>
                  <Td className="text-muted">{u.departmentName ?? "–"}</Td>
                  <Td className="text-muted">{u.managerName ?? "–"}</Td>
                  <Td className="text-muted">{u.groupName ?? "–"}</Td>
                  <Td>
                    <div className="flex gap-1">
                      {siteIds.map((id, i) => (
                        <Badge key={id} tone={i === 0 ? "blue" : "grey"}>{u.siteNames[u.siteIds.indexOf(id)]}</Badge>
                      ))}
                    </div>
                  </Td>
                  <Td className="text-muted">{u.shiftName ?? "–"}</Td>
                  <Td><DeviceBadge status={u.deviceStatus} /></Td>
                  <Td><ActiveBadge active={u.status === "ACTIVE"} /></Td>
                  <Td className="text-muted">{fmtDateTime(u.lastLoginAt)}</Td>
                  <Td className="text-right">
                    <div className="flex justify-end gap-0.5">
                      <Link href={`/users/${u.id}`} aria-label="View" title="View" className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] text-muted hover:bg-porcelain hover:text-ink">
                        <Eye size={16} />
                      </Link>
                      <Link href={`/users/${u.id}`} aria-label="Edit" title="Edit" className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] text-muted hover:bg-porcelain hover:text-ink">
                        <Pencil size={16} />
                      </Link>
                      <IconButton
                        aria-label={u.status === "ACTIVE" ? "Deactivate" : "Activate"}
                        title={u.status === "ACTIVE" ? "Deactivate" : "Activate"}
                        onClick={() => setConfirm(u)}
                        className={`h-8 w-8 ${u.status === "ACTIVE" ? "hover:bg-danger-soft hover:text-danger" : "hover:bg-success-soft hover:text-success"}`}
                      >
                        <Power size={16} />
                      </IconButton>
                    </div>
                  </Td>
                </Tr>
              );
            })}
            {!pageRows.length && (
              <tr>
                <Td colSpan={14}>
                  <EmptyState icon={<UsersRound size={28} />} title="No users match" text="Try another tab, filter or search." />
                </Td>
              </tr>
            )}
          </tbody>
        </Table>
        <div className="flex flex-wrap items-center border-t border-line pl-4">
          <Select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className="h-8 w-28 text-[13px]"
            aria-label="Rows per page"
          >
            {[10, 20, 50].map((n) => (
              <option key={n} value={n}>{n} / page</option>
            ))}
          </Select>
          <div className="flex-1">
            <Pagination page={page} pageSize={pageSize} total={rows.length} onPage={setPage} />
          </div>
        </div>
      </Card>
      )}

      <UserStatusModal user={confirm} onClose={() => setConfirm(null)} onConfirm={toggleStatus} busy={busy} />
    </>
  );
}
