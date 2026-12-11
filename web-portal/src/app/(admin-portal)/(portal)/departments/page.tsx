"use client";

import { useMemo, useState } from "react";
import { Building, Pencil, Plus, Power } from "lucide-react";

import { errorNotice, LoadState, PageNotice, type Notice } from "@/components/admin-portal/PageNotice";
import { PageHeader } from "@/components/shared/layout/PageHeader";
import { Button, Card, EmptyState, Field, FilterBar, IconButton, Input, Modal, SearchInput, Select, Table, Td, Th, Tr } from "@/components/shared/ui";
import { ActiveBadge } from "@/components/shared/ui/status";
import { createDepartment, listDepartments, updateDepartment, type DepartmentRow } from "@/lib/admin-portal/api";
import { cn } from "@/lib/cn";
import { useAsync } from "@/lib/use-async";

const CODE_RE = /^[A-Za-z0-9_-]{1,20}$/;

/** Departments: names and codes used on users, filters and reports. Add / rename / deactivate. */
export default function DepartmentsPage() {
  const { data, error, loading, reload } = useAsync(listDepartments, []);
  const list = useMemo(() => [...(data ?? [])].sort((a, b) => a.name.localeCompare(b.name)), [data]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [editing, setEditing] = useState<DepartmentRow | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [confirm, setConfirm] = useState<DepartmentRow | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState(false);

  const rows = list.filter((d) => {
    const q = query.trim().toLowerCase();
    return (!q || `${d.code} ${d.name}`.toLowerCase().includes(q)) && (!status || (status === "ACTIVE" ? d.isActive : !d.isActive));
  });

  const openForm = (d: DepartmentRow | null) => {
    setEditing(d);
    setFormKey((k) => k + 1);
    setFormOpen(true);
  };

  /** POST /departments or PATCH /departments/:id */
  const save = async (body: { name: string; code: string }) => {
    setBusy(true);
    try {
      if (editing) {
        await updateDepartment(editing.id, body);
        setNotice({ tone: "success", text: `Department "${body.name}" updated.` });
      } else {
        await createDepartment(body);
        setNotice({ tone: "success", text: `Department "${body.name}" added.` });
      }
      setFormOpen(false);
      reload();
    } catch (e) {
      setNotice(errorNotice(e, "Couldn't save the department."));
    } finally {
      setBusy(false);
    }
  };

  const applyToggle = async () => {
    if (!confirm) return;
    setBusy(true);
    try {
      await updateDepartment(confirm.id, { is_active: !confirm.isActive });
      setNotice({ tone: "success", text: `Department "${confirm.name}" ${confirm.isActive ? "deactivated" : "activated"}.` });
      reload();
    } catch (e) {
      setNotice(errorNotice(e, "Couldn't change the department."));
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Departments"
        subtitle="Teams people belong to; used on user profiles, filters and reports"
        breadcrumbs={[{ label: "Departments" }]}
        actions={
          <Button onClick={() => openForm(null)}>
            <Plus size={16} /> Add department
          </Button>
        }
      />

      <PageNotice notice={notice} onDismiss={() => setNotice(null)} />

      {!data ? (
        <LoadState loading={loading} error={error} onRetry={reload} label="departments" />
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
                <Th>Status</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <Td colSpan={4}>
                    <EmptyState icon={<Building size={28} />} title="No departments found" text="Adjust the filters or add a department." />
                  </Td>
                </tr>
              ) : (
                rows.map((d) => (
                  <Tr key={d.id}>
                    <Td>
                      <span className="rounded-[6px] bg-primary-soft px-2 py-0.5 font-mono text-[12.5px] font-semibold text-primary">{d.code}</span>
                    </Td>
                    <Td>
                      <button type="button" onClick={() => openForm(d)} className="font-medium hover:text-primary">
                        {d.name}
                      </button>
                    </Td>
                    <Td>
                      <ActiveBadge active={d.isActive} />
                    </Td>
                    <Td className="text-right">
                      <span className="inline-flex items-center gap-0.5">
                        <IconButton aria-label="Edit" title="Edit" onClick={() => openForm(d)} className="h-8 w-8">
                          <Pencil size={16} />
                        </IconButton>
                        <IconButton
                          aria-label={d.isActive ? "Deactivate" : "Activate"}
                          title={d.isActive ? "Deactivate" : "Activate"}
                          onClick={() => setConfirm(d)}
                          className={cn("h-8 w-8", d.isActive ? "hover:text-danger" : "hover:text-success")}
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
            {rows.length} of {list.length} {list.length === 1 ? "department" : "departments"}
          </div>
        </Card>
      )}

      <DepartmentFormModal key={formKey} open={formOpen} department={editing} existing={list} onClose={() => setFormOpen(false)} onSave={save} saving={busy} />

      <Modal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={confirm?.isActive ? "Deactivate department?" : "Activate department?"}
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
            ? "It can no longer be picked for new or edited users. People already in it, and their history, are kept."
            : "It can be picked for users again."}
        </p>
      </Modal>
    </>
  );
}

function DepartmentFormModal({
  open,
  department,
  existing,
  onClose,
  onSave,
  saving,
}: {
  open: boolean;
  department: DepartmentRow | null;
  existing: DepartmentRow[];
  onClose: () => void;
  onSave: (body: { name: string; code: string }) => void;
  saving: boolean;
}) {
  const [name, setName] = useState(department?.name ?? "");
  const [code, setCode] = useState(department?.code ?? "");
  const [errors, setErrors] = useState<{ name?: string; code?: string }>({});

  const submit = () => {
    const n = name.trim();
    const c = code.trim().toUpperCase();
    const others = existing.filter((d) => d.id !== department?.id);
    const e: typeof errors = {};
    if (!n) e.name = "Name is required";
    else if (n.length > 100) e.name = "At most 100 characters";
    else if (others.some((d) => d.name.toLowerCase() === n.toLowerCase())) e.name = "This name is already used";
    if (!c) e.code = "Code is required";
    else if (!CODE_RE.test(c)) e.code = "1-20 letters, digits, - or _";
    else if (others.some((d) => d.code.toUpperCase() === c)) e.code = "This code is already used";
    setErrors(e);
    if (Object.keys(e).length === 0) onSave({ name: n, code: c });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={department ? `Edit department · ${department.name}` : "Add department"}
      subtitle="Shown on user profiles, filters and reports"
      width={460}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={saving}>
            {saving ? "Saving…" : department ? "Save changes" : "Add department"}
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-[120px_1fr]">
        <Field label="Code" required error={errors.code}>
          <Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="e.g. OPS" maxLength={20} />
        </Field>
        <Field label="Name" required error={errors.name}>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Operations" maxLength={100} />
        </Field>
      </div>
    </Modal>
  );
}
