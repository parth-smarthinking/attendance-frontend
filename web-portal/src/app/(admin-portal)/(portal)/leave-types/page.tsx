"use client";

import { useMemo, useState } from "react";
import { Layers, Pencil, Plus, Power } from "lucide-react";

import { LeaveTypeFormModal } from "@/components/admin-portal/leaves/LeaveTypeFormModal";
import { fmtAttachmentRule, fmtDays } from "@/components/admin-portal/leaves/leave-utils";
import { errorNotice, LoadState, PageNotice, type Notice } from "@/components/admin-portal/PageNotice";
import { PageHeader } from "@/components/shared/layout/PageHeader";
import { Badge, Button, Card, EmptyState, FilterBar, IconButton, Modal, SearchInput, Select, Table, Td, Th, Tr } from "@/components/shared/ui";
import { ActiveBadge } from "@/components/shared/ui/status";
import { createLeaveType, listLeaveTypes, updateLeaveType } from "@/lib/admin-portal/leave-types";
import { cn } from "@/lib/cn";
import type { LeaveType } from "@/lib/types";
import { useAsync } from "@/lib/use-async";

/** W20 — Leave types: the kinds of leave employees can apply for, and their rules. Add / edit in a modal. */
export default function LeaveTypesPage() {
  const { data, error, loading, reload } = useAsync(listLeaveTypes, []);
  const list = useMemo(() => data ?? [], [data]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [editing, setEditing] = useState<LeaveType | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [confirm, setConfirm] = useState<LeaveType | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState(false);

  const rows = list.filter((t) => {
    const q = query.trim().toLowerCase();
    return (!q || `${t.code} ${t.name}`.toLowerCase().includes(q)) && (!status || (status === "ACTIVE" ? t.isActive : !t.isActive));
  });

  const openForm = (t: LeaveType | null) => {
    setEditing(t);
    setFormKey((k) => k + 1);
    setFormOpen(true);
  };

  /** POST /leave-types or PATCH /leave-types/:id */
  const save = async (t: Omit<LeaveType, "id">) => {
    setBusy(true);
    try {
      if (editing) {
        await updateLeaveType(editing.id, t);
        setNotice({ tone: "success", text: `Leave type "${t.name}" updated.` });
      } else {
        await createLeaveType(t);
        setNotice({ tone: "success", text: `Leave type "${t.name}" added.` });
      }
      setFormOpen(false);
      reload();
    } catch (e) {
      setNotice(errorNotice(e, "Couldn't save the leave type."));
    } finally {
      setBusy(false);
    }
  };

  const applyToggle = async () => {
    if (!confirm) return;
    setBusy(true);
    try {
      await updateLeaveType(confirm.id, { isActive: !confirm.isActive });
      setNotice({ tone: "success", text: `Leave type "${confirm.name}" ${confirm.isActive ? "deactivated" : "activated"}.` });
      reload();
    } catch (e) {
      setNotice(errorNotice(e, "Couldn't change the leave type."));
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Leave types"
        subtitle="Kinds of leave employees can apply for, and their rules"
        breadcrumbs={[{ label: "Leave types" }]}
        actions={
          <Button onClick={() => openForm(null)}>
            <Plus size={16} /> Add leave type
          </Button>
        }
      />

      <PageNotice notice={notice} onDismiss={() => setNotice(null)} />

      {!data ? (
        <LoadState loading={loading} error={error} onRetry={reload} label="leave types" />
      ) : (
        <Card>
          <FilterBar>
            <SearchInput value={query} onChange={setQuery} placeholder="Search code or name" className="w-64" />
            <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-36" aria-label="Status">
              <option value="">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </Select>
          </FilterBar>
          <Table>
            <thead>
              <tr>
                <Th>Code</Th>
                <Th>Name</Th>
                <Th>Paid</Th>
                <Th>Yearly quota</Th>
                <Th>Carry forward max</Th>
                <Th>Half day</Th>
                <Th>Attachment rule</Th>
                <Th>Status</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <Td colSpan={9}>
                    <EmptyState icon={<Layers size={28} />} title="No leave types found" text="Adjust the filters or add a leave type." />
                  </Td>
                </tr>
              ) : (
                rows.map((t) => (
                  <Tr key={t.id}>
                    <Td>
                      <span className="rounded-[6px] bg-primary-soft px-2 py-0.5 font-mono text-[12.5px] font-semibold text-primary">{t.code}</span>
                    </Td>
                    <Td>
                      <button type="button" onClick={() => openForm(t)} className="font-medium hover:text-primary">
                        {t.name}
                      </button>
                    </Td>
                    <Td>{t.isPaid ? <Badge tone="green">Paid</Badge> : <Badge tone="grey">Unpaid</Badge>}</Td>
                    <Td>{fmtDays(t.yearlyQuota)}</Td>
                    <Td className={t.carryForwardMax ? "" : "text-muted"}>{t.carryForwardMax ? fmtDays(t.carryForwardMax) : "None"}</Td>
                    <Td className={t.allowHalfDay ? "" : "text-muted"}>{t.allowHalfDay ? "Allowed" : "No"}</Td>
                    <Td className={t.attachmentRule === "NONE" ? "text-muted" : ""}>{fmtAttachmentRule(t.attachmentRule, t.attachmentAfterDays)}</Td>
                    <Td>
                      <ActiveBadge active={t.isActive} />
                    </Td>
                    <Td className="text-right">
                      <span className="inline-flex items-center gap-0.5">
                        <IconButton aria-label="Edit" title="Edit" onClick={() => openForm(t)} className="h-8 w-8">
                          <Pencil size={16} />
                        </IconButton>
                        <IconButton
                          aria-label={t.isActive ? "Deactivate" : "Activate"}
                          title={t.isActive ? "Deactivate" : "Activate"}
                          onClick={() => setConfirm(t)}
                          className={cn("h-8 w-8", t.isActive ? "hover:text-danger" : "hover:text-success")}
                        >
                          <Power size={16} />
                        </IconButton>
                      </span>
                    </Td>
                  </Tr>
                ))
              )}
            </tbody>
          </Table>
          <div className="px-4 py-3 text-[13px] text-muted">
            {rows.length} of {list.length} leave types
          </div>
        </Card>
      )}

      <LeaveTypeFormModal key={formKey} open={formOpen} leaveType={editing} existing={list} onClose={() => setFormOpen(false)} onSave={save} saving={busy} />

      <Modal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={confirm?.isActive ? "Deactivate leave type?" : "Activate leave type?"}
        subtitle={confirm ? `${confirm.code} · ${confirm.name}` : undefined}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(null)}>
              Cancel
            </Button>
            <Button variant={confirm?.isActive ? "danger" : "success"} onClick={applyToggle} disabled={busy}>
              {confirm?.isActive ? "Deactivate" : "Activate"}
            </Button>
          </>
        }
      >
        <p className="text-[14px] text-muted">
          {confirm?.isActive
            ? "Employees will no longer be able to apply for this leave. Requests and balances already recorded are kept."
            : "Employees will be able to apply for this leave again."}
        </p>
      </Modal>
    </>
  );
}
