"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Ban, Download, ListFilter, ShieldCheck, ShieldX, Smartphone, UserRound } from "lucide-react";

import { DeviceActionModal, type DeviceAction } from "@/components/admin-portal/devices/DeviceActionModal";
import { RowMenu, type RowMenuItem } from "@/components/admin-portal/devices/RowMenu";
import { PageHeader } from "@/components/shared/layout/PageHeader";
import { Badge, Button, Card, EmptyState, Pagination, PersonCell, SearchInput, Select, Table, Tabs, Td, Th, Tr } from "@/components/shared/ui";
import { DeviceBadge } from "@/components/shared/ui/status";
import { SortTh, nextSort, type SortDir } from "@/components/admin-portal/users/SortTh";
import { fmtDateTime, fmtPlatform } from "@/lib/format";
import { errorNotice, LoadState, PageNotice, type Notice } from "@/components/admin-portal/PageNotice";
import { decideDevice, downloadFile, listDevices, listUsers, type DeviceRow } from "@/lib/admin-portal/api";
import { useDeptScope } from "@/lib/admin-portal/dept-scope";
import { useRefData } from "@/lib/admin-portal/ref-data";
import { useAsync } from "@/lib/use-async";

type Device = DeviceRow;

/** Devices plus each user's sites, for the site filter. */
async function loadDevices() {
  const [devices, users] = await Promise.all([listDevices(), listUsers()]);
  return { devices, siteIdsOf: new Map(users.map((u) => [u.id, u.siteIds])), deptOf: new Map(users.map((u) => [u.id, u.departmentId])) };
}

type Tab = "PENDING" | "APPROVED" | "ALL";
type SortKey = "requested" | "employee" | "lastSeen";

const PAGE_SIZE = 12;

/** W10 — Devices list / approvals queue (default filter PENDING). */
export default function DevicesPage() {
  const router = useRouter();
  const { data, error, loading, reload } = useAsync(loadDevices, []);
  const list = useMemo(() => data?.devices ?? [], [data]);
  const [deptId] = useDeptScope(); // top-bar department filter
  const { sites } = useRefData();
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<Tab>("PENDING");
  const [query, setQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [platform, setPlatform] = useState("");
  const [flag, setFlag] = useState("");
  const [status, setStatus] = useState("");
  const [siteId, setSiteId] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: "requested", dir: "desc" });
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState<{ action: DeviceAction; device: Device } | null>(null);
  const [notice, setNotice] = useState<Notice>(null);

  const approvedOf = (d: Device) => list.find((x) => x.userId === d.userId && x.id !== d.id && x.status === "APPROVED");

  const filtered = list.filter((d) => {
    const u = d.user;
    return (
      (!platform || d.platform === platform) &&
      (!flag || (flag === "flagged" ? d.isRooted || d.isEmulator : !d.isRooted && !d.isEmulator)) &&
      (!siteId || (data?.siteIdsOf.get(u.id) ?? []).includes(siteId)) &&
      (!deptId || data?.deptOf.get(u.id) === deptId) &&
      (!query || `${u.fullName} ${u.employeeCode} ${d.model} ${d.deviceUid}`.toLowerCase().includes(query.toLowerCase()))
    );
  });
  const counts = {
    PENDING: filtered.filter((d) => d.status === "PENDING").length,
    APPROVED: filtered.filter((d) => d.status === "APPROVED").length,
    ALL: filtered.length,
  };

  const rows = filtered
    .filter((d) => (tab === "ALL" ? !status || d.status === status : d.status === tab))
    .sort((a, b) => {
      const val = (d: Device) => (sort.key === "requested" ? d.createdAt : sort.key === "lastSeen" ? (d.lastSeenAt ?? "") : d.user.fullName);
      const r = val(a).localeCompare(val(b));
      return sort.dir === "asc" ? r : -r;
    });
  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const activeFilters = [platform, flag, siteId, status].filter(Boolean).length;

  /** POST /devices/:id/approve | reject | revoke. Approving revokes the user's other approved device. */
  const confirm = async (remark: string) => {
    if (!target) return;
    const { action, device } = target;
    const old = action === "approve" ? approvedOf(device) : undefined;
    setBusy(true);
    try {
      await decideDevice(device.id, action, remark);
      const name = device.user.fullName;
      setNotice({
        tone: "success",
        text:
          action === "approve"
            ? `${device.model} approved for ${name}.${old ? ` ${old.model} was revoked.` : ""}`
            : `${device.model} of ${name} was ${action === "reject" ? "rejected" : "revoked"}.`,
      });
      setTarget(null);
      reload();
    } catch (e) {
      setNotice(errorNotice(e, "Couldn't update the device."));
      setTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const exportList = async () => {
    try {
      await downloadFile("/devices/export", "devices.xlsx", { status: tab === "ALL" ? status || undefined : tab, platform: platform || undefined, search: query || undefined });
    } catch (e) {
      setNotice(errorNotice(e, "Couldn't export the devices."));
    }
  };

  const menuFor = (d: Device): RowMenuItem[] => {
    const items: RowMenuItem[] = [{ label: "View user", icon: <UserRound size={15} />, onSelect: () => router.push(`/users/${d.userId}`) }];
    // Rooted / emulator devices can't be approved (DEV-08).
    if (d.status !== "APPROVED" && !d.isRooted && !d.isEmulator) items.push({ label: "Approve", icon: <ShieldCheck size={15} />, onSelect: () => setTarget({ action: "approve", device: d }), divider: true });
    if (d.status === "PENDING") items.push({ label: "Reject", icon: <ShieldX size={15} />, danger: true, onSelect: () => setTarget({ action: "reject", device: d }) });
    if (d.status === "APPROVED") items.push({ label: "Revoke", icon: <Ban size={15} />, danger: true, onSelect: () => setTarget({ action: "revoke", device: d }), divider: true });
    return items;
  };

  const modalTarget = target ? { ...target, user: target.device.user, currentApproved: approvedOf(target.device) } : null;

  return (
    <>
      <PageHeader
        title="Devices"
        subtitle="Phones registered by employees. Only one approved device per user."
        breadcrumbs={[{ label: "Devices" }]}
        actions={
          <Button variant="secondary" onClick={exportList}>
            <Download size={16} /> Export
          </Button>
        }
      />

      <Card>
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line px-5 pt-3">
          <Tabs
            className="border-b-0"
            value={tab}
            onChange={(t) => {
              setTab(t);
              setPage(1);
            }}
            tabs={[
              { value: "PENDING", label: "Pending", count: counts.PENDING },
              { value: "APPROVED", label: "Approved", count: counts.APPROVED },
              { value: "ALL", label: "All devices", count: counts.ALL },
            ]}
          />
          <div className="flex w-full items-center gap-2 pb-2.5 sm:w-auto">
            <SearchInput
              value={query}
              onChange={(v) => {
                setQuery(v);
                setPage(1);
              }}
              placeholder="Search employee, model, ID"
              className="min-w-0 flex-1 sm:w-64 sm:flex-none"
            />
            <Button className="shrink-0" variant={showFilters || activeFilters ? "secondary" : "ghost"} onClick={() => setShowFilters((s) => !s)}>
              <ListFilter size={16} /> {activeFilters ? `Filters · ${activeFilters}` : "Add filters"}
            </Button>
          </div>
        </div>

        {showFilters && (
          <div className="flex flex-wrap items-center gap-3 border-b border-line bg-[#fafbfd] px-5 py-3">
            <Select value={platform} onChange={(e) => { setPlatform(e.target.value); setPage(1); }} className="w-40">
              <option value="">All platforms</option>
              <option value="ANDROID">Android</option>
              <option value="IOS">iOS</option>
              <option value="WEB">Web browser</option>
            </Select>
            <Select value={flag} onChange={(e) => { setFlag(e.target.value); setPage(1); }} className="w-48">
              <option value="">Any integrity</option>
              <option value="flagged">Rooted / emulator</option>
              <option value="clean">Not flagged</option>
            </Select>
            <Select value={siteId} onChange={(e) => { setSiteId(e.target.value); setPage(1); }} className="w-48">
              <option value="">All sites</option>
              {sites.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </Select>
            {tab === "ALL" && (
              <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="w-40">
                <option value="">All statuses</option>
                <option value="PENDING">Pending</option>
                <option value="APPROVED">Approved</option>
                <option value="REJECTED">Rejected</option>
                <option value="REVOKED">Revoked</option>
              </Select>
            )}
            {activeFilters > 0 && (
              <Button variant="ghost" size="sm" onClick={() => { setPlatform(""); setFlag(""); setSiteId(""); setStatus(""); setPage(1); }}>
                Clear filters
              </Button>
            )}
          </div>
        )}

        <PageNotice notice={notice} onDismiss={() => setNotice(null)} className="mb-0 rounded-none border-x-0 border-t-0" />

        {!data && (
          <div className="p-4">
            <LoadState loading={loading} error={error} onRetry={reload} label="devices" />
          </div>
        )}


        {data && (
        <>
        <Table>
          <thead>
            <tr>
              <Th>Device</Th>
              <SortTh k="employee" sort={sort} onSort={(k) => setSort(nextSort(sort, k))}>Employee</SortTh>
              <Th>Platform</Th>
              <Th>OS</Th>
              <Th>App version</Th>
              <Th>Rooted / Emulator</Th>
              <Th>Current approved device</Th>
              <Th>Status</Th>
              <SortTh k="requested" sort={sort} onSort={(k) => setSort(nextSort(sort, k))}>Requested</SortTh>
              <SortTh k="lastSeen" sort={sort} onSort={(k) => setSort(nextSort(sort, k))}>Last seen</SortTh>
              <Th className="w-12" />
            </tr>
          </thead>
          <tbody>
            {pageRows.map((d) => {
              const u = d.user;
              const current = approvedOf(d);
              const flagged = d.isRooted || d.isEmulator;
              return (
                <Tr key={d.id}>
                  <Td>
                    <span className="flex items-center gap-3">
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${flagged ? "bg-danger-soft text-danger" : "bg-primary-soft text-primary"}`}>
                        <Smartphone size={16} />
                      </span>
                      <span className="min-w-0">
                        <span className="block font-medium text-ink">{d.model}</span>
                        <span className="block font-mono text-[11.5px] text-muted">{d.deviceUid}</span>
                      </span>
                    </span>
                  </Td>
                  <Td>
                    <PersonCell name={u.fullName} sub={u.employeeCode} href={`/users/${u.id}`} size={30} />
                  </Td>
                  <Td className="text-muted">{fmtPlatform(d.platform)}</Td>
                  <Td className="text-muted">{d.osVersion}</Td>
                  <Td className="text-muted">
                    {d.appVersion}
                  </Td>
                  <Td>
                    {flagged ? (
                      <div className="flex gap-1">
                        {d.isRooted && <Badge tone="red">Rooted</Badge>}
                        {d.isEmulator && <Badge tone="red">Emulator</Badge>}
                      </div>
                    ) : (
                      <span className="text-subtle">No</span>
                    )}
                  </Td>
                  <Td className={current ? "" : "text-subtle"}>
                    {current ? (
                      <span>
                        <span className="font-medium">{current.model}</span>
                        <span className="block text-[12px] text-muted">since {fmtDateTime(current.createdAt)}</span>
                      </span>
                    ) : (
                      "–"
                    )}
                  </Td>
                  <Td>
                    <DeviceBadge status={d.status} />
                    {d.remark && <span className="mt-0.5 block max-w-[180px] truncate text-[12px] text-muted" title={d.remark}>{d.remark}</span>}
                  </Td>
                  <Td className="text-muted">{fmtDateTime(d.createdAt)}</Td>
                  <Td className="text-muted">{fmtDateTime(d.lastSeenAt)}</Td>
                  <Td className="text-right">
                    <RowMenu items={menuFor(d)} label={`Actions for ${d.model}`} />
                  </Td>
                </Tr>
              );
            })}
            {!pageRows.length && (
              <tr>
                <Td colSpan={11}>
                  <EmptyState
                    icon={<Smartphone size={28} />}
                    title={tab === "PENDING" ? "No pending devices" : "No devices match"}
                    text={tab === "PENDING" ? "New phone registrations waiting for approval appear here." : "Try another tab, filter or search."}
                  />
                </Td>
              </tr>
            )}
          </tbody>
        </Table>
        <Pagination page={page} pageSize={PAGE_SIZE} total={rows.length} onPage={setPage} />
        </>
        )}
      </Card>

      <DeviceActionModal target={modalTarget} onClose={() => setTarget(null)} onConfirm={confirm} busy={busy} />
    </>
  );
}
