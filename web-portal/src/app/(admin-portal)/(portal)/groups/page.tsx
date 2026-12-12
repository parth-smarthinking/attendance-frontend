"use client";

import { useMemo, useState } from "react";
import { Pencil, Plus, Trash2, UserPlus, UsersRound } from "lucide-react";

import { errorNotice, LoadState, PageNotice, type Notice } from "@/components/admin-portal/PageNotice";
import { PageHeader } from "@/components/shared/layout/PageHeader";
import { Button, Card, Checkbox, EmptyState, Field, FilterBar, IconButton, Input, Modal, SearchInput, Select, Table, Td, Th, Tr } from "@/components/shared/ui";
import { listUsers, type UserRow } from "@/lib/admin-portal/api";
import { createGroup, deleteGroup, getGroup, listGroups, setGroupMembers, updateGroup, type GroupRow } from "@/lib/admin-portal/groups";
import { useCurrentAdmin } from "@/lib/admin-portal/session";
import { useAsync } from "@/lib/use-async";

/**
 * Groups: an admin organises the employees who work under them (for example by team or project) and filters
 * users by group. Who sees whom still follows who works under which admin. Super Admins see every admin's groups.
 */
export default function GroupsPage() {
  const isSuperAdmin = useCurrentAdmin().role === "SUPER_ADMIN";
  const { data, error, loading, reload } = useAsync(listGroups, []);
  const { data: users } = useAsync(listUsers, []);
  const list = useMemo(() => [...(data ?? [])].sort((a, b) => a.name.localeCompare(b.name)), [data]);
  const admins = useMemo(() => (users ?? []).filter((u) => u.role === "ADMIN" && u.status === "ACTIVE"), [users]);
  const [query, setQuery] = useState("");
  const [ownerId, setOwnerId] = useState("");
  const [editing, setEditing] = useState<GroupRow | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [members, setMembers] = useState<GroupRow | null>(null);
  const [confirm, setConfirm] = useState<GroupRow | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState(false);

  const rows = list.filter((g) => {
    const q = query.trim().toLowerCase();
    return (!q || `${g.name} ${g.description ?? ""} ${g.owner.fullName}`.toLowerCase().includes(q)) && (!ownerId || g.owner.id === ownerId);
  });

  const openForm = (g: GroupRow | null) => {
    setEditing(g);
    setFormKey((k) => k + 1);
    setFormOpen(true);
  };

  const save = async (body: { name: string; description: string | null; owner_id?: string }) => {
    setBusy(true);
    try {
      if (editing) {
        await updateGroup(editing.id, { name: body.name, description: body.description });
        setNotice({ tone: "success", text: `Group "${body.name}" updated.` });
        setFormOpen(false);
      } else {
        const created = await createGroup(body);
        setNotice({ tone: "success", text: `Group "${body.name}" created. Now add its members.` });
        setFormOpen(false);
        setMembers(created);
      }
      reload();
    } catch (e) {
      setNotice(errorNotice(e, "Couldn't save the group."));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!confirm) return;
    setBusy(true);
    try {
      await deleteGroup(confirm.id);
      setNotice({ tone: "success", text: `Group "${confirm.name}" deleted. Its members are now ungrouped.` });
      reload();
    } catch (e) {
      setNotice(errorNotice(e, "Couldn't delete the group."));
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Groups"
        subtitle={isSuperAdmin ? "Every admin's groups of the employees who work under them" : "Organise the employees who work under you, e.g. by team or project"}
        breadcrumbs={[{ label: "Manage" }, { label: "Groups" }]}
        actions={
          <Button onClick={() => openForm(null)}>
            <Plus size={16} /> Add group
          </Button>
        }
      />

      <PageNotice notice={notice} onDismiss={() => setNotice(null)} />

      {!data ? (
        <LoadState loading={loading} error={error} onRetry={reload} label="groups" />
      ) : (
        <Card>
          <FilterBar>
            <SearchInput value={query} onChange={setQuery} placeholder="Search groups" className="w-64" />
            {isSuperAdmin && (
              <Select value={ownerId} onChange={(e) => setOwnerId(e.target.value)} className="w-52" aria-label="Admin">
                <option value="">Every admin</option>
                {admins.map((a) => (
                  <option key={a.id} value={a.id}>{a.fullName}</option>
                ))}
              </Select>
            )}
          </FilterBar>
          <Table>
            <thead>
              <tr>
                <Th>Name</Th>
                <Th>Description</Th>
                {isSuperAdmin && <Th>Admin</Th>}
                <Th>Members</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <Td colSpan={isSuperAdmin ? 5 : 4}>
                    <EmptyState icon={<UsersRound size={28} />} title="No groups yet" text="Add a group, then pick the employees who belong to it." />
                  </Td>
                </tr>
              ) : (
                rows.map((g) => (
                  <Tr key={g.id}>
                    <Td>
                      <button type="button" onClick={() => setMembers(g)} className="font-medium hover:text-primary">
                        {g.name}
                      </button>
                    </Td>
                    <Td className="text-muted">{g.description || "–"}</Td>
                    {isSuperAdmin && <Td className="text-muted">{g.owner.fullName}</Td>}
                    <Td>{g.memberCount}</Td>
                    <Td className="text-right">
                      <span className="inline-flex items-center gap-0.5">
                        <IconButton aria-label="Members" title="Members" onClick={() => setMembers(g)} className="h-8 w-8">
                          <UserPlus size={16} />
                        </IconButton>
                        <IconButton aria-label="Edit" title="Edit" onClick={() => openForm(g)} className="h-8 w-8">
                          <Pencil size={16} />
                        </IconButton>
                        <IconButton aria-label="Delete" title="Delete" onClick={() => setConfirm(g)} className="h-8 w-8 hover:text-danger">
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
            {rows.length} of {list.length} {list.length === 1 ? "group" : "groups"}
          </div>
        </Card>
      )}

      <GroupFormModal key={formKey} open={formOpen} group={editing} admins={isSuperAdmin ? admins : null} onClose={() => setFormOpen(false)} onSave={save} saving={busy} />

      {members && (
        <MembersModal
          group={members}
          people={(users ?? []).filter((u) => u.role === "EMPLOYEE" && u.managerId === members.owner.id)}
          onClose={() => setMembers(null)}
          onSaved={(count) => {
            setNotice({ tone: "success", text: `"${members.name}" now has ${count} ${count === 1 ? "member" : "members"}.` });
            setMembers(null);
            reload();
          }}
          onError={(e) => setNotice(errorNotice(e, "Couldn't change the members."))}
        />
      )}

      <Modal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title="Delete group?"
        subtitle={confirm?.name}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={remove} disabled={busy}>
              Delete
            </Button>
          </>
        }
      >
        <p className="text-[14px] text-muted">Its members stay, ungrouped. Their attendance and history are not affected.</p>
      </Modal>
    </>
  );
}

function GroupFormModal({
  open,
  group,
  admins,
  onClose,
  onSave,
  saving,
}: {
  open: boolean;
  group: GroupRow | null;
  /** Super Admin: the admins a new group can belong to. */
  admins: UserRow[] | null;
  onClose: () => void;
  onSave: (body: { name: string; description: string | null; owner_id?: string }) => void;
  saving: boolean;
}) {
  const [name, setName] = useState(group?.name ?? "");
  const [description, setDescription] = useState(group?.description ?? "");
  const [ownerId, setOwnerId] = useState("");
  const [errors, setErrors] = useState<{ name?: string; owner?: string }>({});
  const pickOwner = !group && !!admins;

  const submit = () => {
    const n = name.trim();
    const e: typeof errors = {};
    if (!n) e.name = "Name is required";
    else if (n.length > 80) e.name = "At most 80 characters";
    if (pickOwner && !ownerId) e.owner = "Choose the admin this group belongs to";
    setErrors(e);
    if (Object.keys(e).length === 0) onSave({ name: n, description: description.trim() || null, ...(pickOwner ? { owner_id: ownerId } : {}) });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={group ? `Edit group · ${group.name}` : "Add group"}
      subtitle="For example a team or a project"
      width={480}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={saving}>
            {saving ? "Saving…" : group ? "Save changes" : "Add group"}
          </Button>
        </>
      }
    >
      <div className="grid gap-4">
        {pickOwner && (
          <Field label="Admin" required error={errors.owner} hint="Only employees who work under this admin can join">
            <Select value={ownerId} onChange={(e) => setOwnerId(e.target.value)}>
              <option value="">Select an admin</option>
              {admins!.map((a) => (
                <option key={a.id} value={a.id}>{a.fullName} · {a.employeeCode}</option>
              ))}
            </Select>
          </Field>
        )}
        <Field label="Name" required error={errors.name}>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Field installers" maxLength={80} />
        </Field>
        <Field label="Description">
          <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional" maxLength={255} />
        </Field>
      </div>
    </Modal>
  );
}

function MembersModal({
  group,
  people,
  onClose,
  onSaved,
  onError,
}: {
  group: GroupRow;
  /** Everyone who may join: employees who work under the group's admin. */
  people: UserRow[];
  onClose: () => void;
  onSaved: (count: number) => void;
  onError: (e: unknown) => void;
}) {
  const { data } = useAsync(() => getGroup(group.id), [group.id]);
  const [picked, setPicked] = useState<Set<string> | null>(null);
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const current = picked ?? new Set((data?.members ?? []).map((m) => m.id));
  const shown = people
    .filter((p) => !query || `${p.fullName} ${p.employeeCode}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => a.fullName.localeCompare(b.fullName));

  const toggle = (id: string) => {
    const next = new Set(current);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setPicked(next);
  };

  const save = async () => {
    setSaving(true);
    try {
      await setGroupMembers(group.id, [...current]);
      onSaved(current.size);
    } catch (e) {
      onError(e);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={`Members · ${group.name}`}
      subtitle={`Employees who work under ${group.owner.fullName}`}
      width={520}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} disabled={saving || !data}>
            {saving ? "Saving…" : `Save (${current.size})`}
          </Button>
        </>
      }
    >
      <SearchInput value={query} onChange={setQuery} placeholder="Search name or code" className="mb-3 w-full" />
      <div className="max-h-[360px] overflow-y-auto rounded-[var(--radius-control)] border border-line">
        {!data ? (
          <p className="px-4 py-6 text-center text-[13.5px] text-muted">Loading…</p>
        ) : shown.length === 0 ? (
          <p className="px-4 py-6 text-center text-[13.5px] text-muted">No employees work under {group.owner.fullName} yet.</p>
        ) : (
          shown.map((p) => (
            <div key={p.id} className="flex items-center gap-3 border-b border-line px-4 py-2.5 last:border-b-0 hover:bg-porcelain">
              <span className="flex-1">
                <Checkbox
                  checked={current.has(p.id)}
                  onChange={() => toggle(p.id)}
                  label={
                    <span className="text-[13.5px]">
                      <span className="font-medium text-ink">{p.fullName}</span> <span className="text-muted">· {p.employeeCode}</span>
                    </span>
                  }
                />
              </span>
              {p.groupId && p.groupId !== group.id && <span className="text-[12px] text-subtle">in {p.groupName}</span>}
            </div>
          ))
        )}
      </div>
      <p className="mt-2 text-[12.5px] text-muted">Someone already in another group moves to this one.</p>
    </Modal>
  );
}
