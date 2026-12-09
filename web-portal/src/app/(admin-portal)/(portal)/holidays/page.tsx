"use client";

import { useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, CircleCheck, LayoutGrid, List, Pencil, Plus, Trash2, X } from "lucide-react";

import { HolidayCalendar } from "@/components/admin-portal/holidays/HolidayCalendar";
import { HolidayFormModal } from "@/components/admin-portal/holidays/HolidayFormModal";
import { UpcomingHolidays } from "@/components/admin-portal/holidays/UpcomingHolidays";
import { addMonths, MONTHS, parseYm } from "@/components/admin-portal/holidays/calendar-utils";
import { PageHeader } from "@/components/shared/layout/PageHeader";
import { SortableTh } from "@/components/admin-portal/sites/SortableTh";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  IconButton,
  Modal,
  Pagination,
  Segmented,
  Select,
  Table,
  Td,
  Th,
  Tr,
} from "@/components/shared/ui";
import { fmtDate, fmtWeekday } from "@/lib/format";
import { holidays as seedHolidays, siteById, sites, TODAY } from "@/lib/mock-data";
import type { Holiday } from "@/lib/types";

type View = "month" | "list";
const PAGE_SIZE = 12;

/** W14 — Holidays: upcoming list, month calendar / BRD list, add/edit modal. */
export default function HolidaysPage() {
  const [list, setList] = useState<Holiday[]>(seedHolidays);
  const [view, setView] = useState<View>("month");
  const [ym, setYm] = useState(() => parseYm(TODAY));
  const [siteFilter, setSiteFilter] = useState("");
  const [yearFilter, setYearFilter] = useState(TODAY.slice(0, 4));
  const [sortDir, setSortDir] = useState<1 | -1>(1);
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [editing, setEditing] = useState<Holiday | null>(null);
  const [defaultDate, setDefaultDate] = useState<string | undefined>();
  const [confirm, setConfirm] = useState<Holiday | null>(null);
  const [banner, setBanner] = useState("");

  /** Site filter: "All sites" holidays always apply; a chosen site also shows its own. */
  const scoped = useMemo(() => list.filter((h) => !siteFilter || h.siteId === null || h.siteId === siteFilter), [list, siteFilter]);

  const years = useMemo(() => Array.from(new Set([TODAY.slice(0, 4), ...list.map((h) => h.date.slice(0, 4))])).sort(), [list]);
  const tableRows = useMemo(
    () =>
      scoped
        .filter((h) => !yearFilter || h.date.startsWith(yearFilter))
        .sort((a, b) => a.date.localeCompare(b.date) * sortDir),
    [scoped, yearFilter, sortDir],
  );
  const pageRows = tableRows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const monthCount = scoped.filter((h) => h.date.startsWith(`${ym.year}-${String(ym.month + 1).padStart(2, "0")}`)).length;

  const openForm = (h: Holiday | null, date?: string) => {
    setEditing(h);
    setDefaultDate(date);
    setFormKey((k) => k + 1);
    setFormOpen(true);
  };

  const save = (h: Holiday) => {
    if (editing) {
      setList((l) => l.map((x) => (x.id === editing.id ? { ...h, id: editing.id } : x)));
      setBanner(`Holiday "${h.name}" updated.`);
    } else {
      setList((l) => {
        const next = Math.max(0, ...l.map((x) => Number(x.id.replace(/\D/g, "")) || 0)) + 1;
        return [...l, { ...h, id: `h${next}` }];
      });
      setBanner(`Holiday "${h.name}" added on ${fmtDate(h.date)}.`);
    }
    setYm(parseYm(h.date));
    setFormOpen(false);
  };

  const remove = () => {
    if (!confirm) return;
    setList((l) => l.filter((x) => x.id !== confirm.id));
    setBanner(`Holiday "${confirm.name}" deleted.`);
    setConfirm(null);
  };

  const goTo = (h: Holiday) => {
    setYm(parseYm(h.date));
    setView("month");
  };

  return (
    <>
      <PageHeader
        title="Holidays"
        subtitle="Company and site holidays; holiday status overrides absent"
        breadcrumbs={[{ label: "Holidays" }]}
        actions={
          <>
            <Select
              value={siteFilter}
              onChange={(e) => {
                setSiteFilter(e.target.value);
                setPage(1);
              }}
              className="w-48"
            >
              <option value="">All sites</option>
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
            <Button onClick={() => openForm(null)}>
              <Plus size={16} /> Add holiday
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

      <div className="grid gap-4 xl:grid-cols-[300px_1fr]">
        <div>
          <UpcomingHolidays holidays={scoped} today={TODAY} onSelect={goTo} />
        </div>

        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
            {view === "month" ? (
              <div className="flex items-center gap-2">
                <div className="flex">
                  <IconButton aria-label="Previous month" onClick={() => setYm((v) => addMonths(v.year, v.month, -1))} className="h-9 w-9 rounded-r-none border border-line-strong">
                    <ChevronLeft size={16} />
                  </IconButton>
                  <IconButton aria-label="Next month" onClick={() => setYm((v) => addMonths(v.year, v.month, 1))} className="-ml-px h-9 w-9 rounded-l-none border border-line-strong">
                    <ChevronRight size={16} />
                  </IconButton>
                </div>
                <Button variant="secondary" size="sm" onClick={() => setYm(parseYm(TODAY))} className="h-9">
                  Today
                </Button>
              </div>
            ) : (
              <Select
                value={yearFilter}
                onChange={(e) => {
                  setYearFilter(e.target.value);
                  setPage(1);
                }}
                className="w-32"
              >
                <option value="">All years</option>
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </Select>
            )}
            <div className="text-center">
              <h3 className="text-[16px] font-semibold text-ink">
                {view === "month" ? `${MONTHS[ym.month]} ${ym.year}` : yearFilter ? `Holidays ${yearFilter}` : "All holidays"}
              </h3>
              <p className="text-[12px] text-muted">
                {view === "month" ? `${monthCount} holiday${monthCount === 1 ? "" : "s"} this month` : `${tableRows.length} holidays`}
              </p>
            </div>
            <Segmented
              value={view}
              onChange={setView}
              options={[
                { value: "month", label: <><LayoutGrid size={14} /> Month</> },
                { value: "list", label: <><List size={14} /> List</> },
              ]}
            />
          </div>

          {view === "month" ? (
            <>
              <HolidayCalendar
                year={ym.year}
                month={ym.month}
                today={TODAY}
                holidays={scoped}
                onDayClick={(d) => openForm(null, d)}
                onHolidayClick={(h) => openForm(h)}
              />
              <div className="flex flex-wrap items-center gap-4 border-t border-line px-4 py-2.5 text-[12px] text-muted">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-primary" /> Holiday
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-warning" /> Optional
                </span>
                <span>Click a day to add a holiday, or a holiday to edit it.</span>
              </div>
            </>
          ) : (
            <>
              <Table>
                <thead>
                  <tr>
                    <SortableTh active dir={sortDir} onClick={() => setSortDir((d) => (d === 1 ? -1 : 1))}>
                      Date
                    </SortableTh>
                    <Th>Day</Th>
                    <Th>Name</Th>
                    <Th>Applies to</Th>
                    <Th>Optional</Th>
                    <Th className="text-right">Actions</Th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.length === 0 ? (
                    <tr>
                      <Td colSpan={6}>
                        <EmptyState icon={<CalendarDays size={28} />} title="No holidays" text="Change the filters or add a holiday." />
                      </Td>
                    </tr>
                  ) : (
                    pageRows.map((h) => (
                      <Tr key={h.id} className={h.date < TODAY ? "text-muted" : undefined}>
                        <Td className="font-medium">{fmtDate(h.date)}</Td>
                        <Td>{fmtWeekday(h.date)}</Td>
                        <Td>
                          <span className="font-medium">{h.name}</span>
                          {h.date < TODAY && <span className="ml-2 text-[12px] text-subtle">Past</span>}
                        </Td>
                        <Td>{h.siteId ? siteById(h.siteId)?.name ?? "Unknown site" : <Badge tone="blue">All sites</Badge>}</Td>
                        <Td>{h.isOptional ? <Badge tone="amber">Optional</Badge> : <span className="text-muted">No</span>}</Td>
                        <Td className="text-right">
                          <span className="inline-flex items-center gap-0.5">
                            <IconButton aria-label="Edit" title="Edit" onClick={() => openForm(h)} className="h-8 w-8">
                              <Pencil size={16} />
                            </IconButton>
                            <IconButton aria-label="Delete" title="Delete" onClick={() => setConfirm(h)} className="h-8 w-8 hover:text-danger">
                              <Trash2 size={16} />
                            </IconButton>
                          </span>
                        </Td>
                      </Tr>
                    ))
                  )}
                </tbody>
              </Table>
              <Pagination page={page} pageSize={PAGE_SIZE} total={tableRows.length} onPage={setPage} />
            </>
          )}
        </Card>
      </div>

      <HolidayFormModal
        key={formKey}
        open={formOpen}
        holiday={editing}
        defaultDate={defaultDate}
        existing={list}
        onClose={() => setFormOpen(false)}
        onSave={save}
      />

      <Modal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title="Delete holiday?"
        subtitle={confirm ? `${confirm.name} · ${fmtDate(confirm.date)}` : undefined}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={remove}>
              <Trash2 size={15} /> Delete
            </Button>
          </>
        }
      >
        <p className="text-[14px] text-muted">
          Attendance on this date will no longer be marked Holiday for {confirm?.siteId ? siteById(confirm.siteId)?.name : "all sites"}. This cannot
          be undone.
        </p>
      </Modal>
    </>
  );
}
