"use client";

import { useMemo, useState } from "react";
import { CalendarRange, CircleCheck, Clock, List, Moon, Pencil, Plus, Power, X } from "lucide-react";

import { PageHeader } from "@/components/shared/layout/PageHeader";
import { ShiftFormModal, type ShiftRow } from "@/components/admin-portal/shifts/ShiftFormModal";
import { ShiftWeekGrid } from "@/components/admin-portal/shifts/ShiftWeekGrid";
import { fmtClock, shiftColor } from "@/components/admin-portal/shifts/shift-utils";
import { SortableTh } from "@/components/admin-portal/sites/SortableTh";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  FilterBar,
  IconButton,
  Modal,
  SearchInput,
  Segmented,
  Select,
  Table,
  Td,
  Th,
  Tr,
} from "@/components/shared/ui";
import { ActiveBadge } from "@/components/shared/ui/status";
import { cn } from "@/lib/cn";
import { WEEKDAYS } from "@/lib/format";
import { shifts as seedShifts } from "@/lib/mock-data";

type View = "week" | "list";

/** W13 — Shifts: weekly schedule grid + BRD list, add/edit in a modal. */
export default function ShiftsPage() {
  const [list, setList] = useState<ShiftRow[]>(() => seedShifts.map((s) => ({ ...s, earlyCheckInMin: null })));
  const [view, setView] = useState<View>("week");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [sortDir, setSortDir] = useState<1 | -1>(1);
  const [sorted, setSorted] = useState(false);
  const [editing, setEditing] = useState<ShiftRow | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [confirm, setConfirm] = useState<ShiftRow | null>(null);
  const [banner, setBanner] = useState("");

  const colorOf = useMemo(() => new Map(list.map((s, i) => [s.id, shiftColor(s, i)])), [list]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const r = list
      .filter((s) => !q || s.name.toLowerCase().includes(q))
      .filter((s) => !status || (status === "ACTIVE" ? s.isActive : !s.isActive));
    return sorted ? [...r].sort((a, b) => a.name.localeCompare(b.name) * sortDir) : r;
  }, [list, query, status, sorted, sortDir]);

  const openForm = (s: ShiftRow | null) => {
    setEditing(s);
    setFormKey((k) => k + 1);
    setFormOpen(true);
  };

  const save = (s: ShiftRow) => {
    if (editing) {
      setList((l) => l.map((x) => (x.id === editing.id ? { ...s, id: editing.id } : x)));
      setBanner(`Shift "${s.name}" updated.`);
    } else {
      setList((l) => {
        const next = Math.max(0, ...l.map((x) => Number(x.id.replace(/\D/g, "")) || 0)) + 1;
        return [...l, { ...s, id: `sh${next}` }];
      });
      setBanner(`Shift "${s.name}" added.`);
    }
    setFormOpen(false);
  };

  const applyToggle = () => {
    if (!confirm) return;
    setList((l) => l.map((x) => (x.id === confirm.id ? { ...x, isActive: !x.isActive } : x)));
    setBanner(`Shift "${confirm.name}" ${confirm.isActive ? "deactivated" : "activated"}.`);
    setConfirm(null);
  };

  return (
    <>
      <PageHeader
        title="Shifts"
        subtitle="Working hours, grace and week-off rules"
        breadcrumbs={[{ label: "Shifts" }]}
        actions={
          <>
            <Segmented
              value={view}
              onChange={setView}
              options={[
                { value: "week", label: <><CalendarRange size={14} /> Week view</> },
                { value: "list", label: <><List size={14} /> List</> },
              ]}
            />
            <Button onClick={() => openForm(null)}>
              <Plus size={16} /> Add shift
            </Button>
          </>
        }
      />

      {banner && (
        <div className="mb-4 flex items-center gap-2 rounded-[var(--radius-control)] border border-success/30 bg-success-soft px-4 py-2.5 text-[13.5px] text-[#0f7a58]">
          <CircleCheck size={16} />
          <span className="flex-1">{banner} (demo, not persisted)</span>
          <IconButton aria-label="Dismiss" onClick={() => setBanner("")} className="h-7 w-7 text-[#0f7a58]">
            <X size={14} />
          </IconButton>
        </div>
      )}

      {view === "week" ? (
        <Card className="overflow-hidden">
          <CardHeader
            title="Weekly schedule"
            subtitle="Each row is a shift; empty days are week offs"
            icon={<Clock size={18} />}
            actions={
              <span className="flex items-center gap-1.5 text-[12.5px] text-muted">
                <Moon size={13} className="text-navy" /> Night shift
              </span>
            }
          />
          {list.length ? (
            <ShiftWeekGrid shifts={list} onEdit={openForm} />
          ) : (
            <EmptyState icon={<Clock size={28} />} title="No shifts yet" text="Add a shift to get started." />
          )}
        </Card>
      ) : (
        <Card>
          <FilterBar>
            <SearchInput value={query} onChange={setQuery} placeholder="Search shift name" className="w-64" />
            <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-36">
              <option value="">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </Select>
          </FilterBar>
          <Table>
            <thead>
              <tr>
                <SortableTh
                  active={sorted}
                  dir={sortDir}
                  onClick={() => {
                    if (sorted) setSortDir((d) => (d === 1 ? -1 : 1));
                    else setSorted(true);
                  }}
                >
                  Name
                </SortableTh>
                <Th>Start</Th>
                <Th>End</Th>
                <Th>Night shift</Th>
                <Th>Grace (min)</Th>
                <Th>Half day (min)</Th>
                <Th>Full day (min)</Th>
                <Th>Week off</Th>
                <Th>Users</Th>
                <Th>Status</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <Td colSpan={11}>
                    <EmptyState icon={<Clock size={28} />} title="No shifts found" text="Adjust the filters or add a shift." />
                  </Td>
                </tr>
              ) : (
                rows.map((s) => (
                  <Tr key={s.id}>
                    <Td>
                      <span className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: colorOf.get(s.id) }} />
                        <button type="button" onClick={() => openForm(s)} className="font-medium hover:text-primary">
                          {s.name}
                        </button>
                      </span>
                    </Td>
                    <Td>{fmtClock(s.start)}</Td>
                    <Td>{fmtClock(s.end)}</Td>
                    <Td>
                      {s.isNightShift ? (
                        <Badge tone="navy">
                          <Moon size={11} /> Yes
                        </Badge>
                      ) : (
                        <span className="text-muted">No</span>
                      )}
                    </Td>
                    <Td>{s.graceMin}</Td>
                    <Td>{s.halfDayMin}</Td>
                    <Td>{s.fullDayMin}</Td>
                    <Td>{s.weekOffDays.length ? s.weekOffDays.map((d) => WEEKDAYS[d]).join(", ") : <span className="text-muted">None</span>}</Td>
                    <Td>{s.users}</Td>
                    <Td>
                      <ActiveBadge active={s.isActive} />
                    </Td>
                    <Td className="text-right">
                      <span className="inline-flex items-center gap-0.5">
                        <IconButton aria-label="Edit" title="Edit" onClick={() => openForm(s)} className="h-8 w-8">
                          <Pencil size={16} />
                        </IconButton>
                        <IconButton
                          aria-label={s.isActive ? "Deactivate" : "Activate"}
                          title={s.isActive ? "Deactivate" : "Activate"}
                          onClick={() => setConfirm(s)}
                          className={cn("h-8 w-8", s.isActive ? "hover:text-danger" : "hover:text-success")}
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
            {rows.length} of {list.length} shifts
          </div>
        </Card>
      )}

      <ShiftFormModal key={formKey} open={formOpen} shift={editing} existing={list} onClose={() => setFormOpen(false)} onSave={save} />

      <Modal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={confirm?.isActive ? "Deactivate shift?" : "Activate shift?"}
        subtitle={confirm ? `${confirm.name} · ${fmtClock(confirm.start)} – ${fmtClock(confirm.end)}` : undefined}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(null)}>
              Cancel
            </Button>
            <Button variant={confirm?.isActive ? "danger" : "success"} onClick={applyToggle}>
              {confirm?.isActive ? "Deactivate" : "Activate"}
            </Button>
          </>
        }
      >
        <p className="text-[14px] text-muted">
          {confirm?.isActive ? (
            confirm.users > 0 ? (
              <>
                <b className="text-ink">{confirm.users} users</b> are assigned to this shift. Reassign them before it can be used again for new
                assignments.
              </>
            ) : (
              "The shift will no longer be available for new assignments."
            )
          ) : (
            "The shift will be available for assignments again."
          )}
        </p>
      </Modal>
    </>
  );
}
