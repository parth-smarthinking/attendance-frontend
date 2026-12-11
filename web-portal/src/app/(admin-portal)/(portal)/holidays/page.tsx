"use client";

import { useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, LayoutGrid, List, Pencil, Plus, Trash2 } from "lucide-react";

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
import { errorNotice, LoadState, PageNotice, type Notice } from "@/components/admin-portal/PageNotice";
import { createHoliday, deleteHoliday, listHolidays, updateHoliday, type HolidayRow } from "@/lib/admin-portal/api";
import { useRefData } from "@/lib/admin-portal/ref-data";
import { toCreateHolidayRequest } from "@/lib/api";
import { useToday } from "@/lib/today";
import { useAsync } from "@/lib/use-async";
import type { Holiday } from "@/lib/types";

/** Load these years' holidays (the API lists one calendar year per call). */
async function loadYears(years: number[]) {
  const lists = await Promise.all(years.map((y) => listHolidays(y)));
  return lists.flat();
}

type View = "month" | "list";
const PAGE_SIZE = 12;

/** W14 — Holidays: upcoming list, month calendar / BRD list, add/edit modal. */
export default function HolidaysPage() {
  const TODAY = useToday();
  const thisYear = TODAY ? Number(TODAY.slice(0, 4)) : 0;
  const { sites } = useRefData();
  const [view, setView] = useState<View>("month");
  const [ymState, setYm] = useState<{ year: number; month: number } | null>(null);
  const ym = ymState ?? parseYm(TODAY || "2000-01-01");
  const [siteFilter, setSiteFilter] = useState("");
  const [yearState, setYearFilter] = useState<string | null>(null);
  const yearFilter = yearState ?? String(thisYear);
  const [sortDir, setSortDir] = useState<1 | -1>(1);
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [editing, setEditing] = useState<HolidayRow | null>(null);
  const [defaultDate, setDefaultDate] = useState<string | undefined>();
  const [confirm, setConfirm] = useState<HolidayRow | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState(false);

  // This year and next (for "Upcoming"), plus whichever year the calendar or list shows.
  const yearsToLoad = thisYear ? [...new Set([thisYear, thisYear + 1, ym.year, Number(yearFilter)])].sort() : [];
  const { data, error, loading, reload } = useAsync(
    () => (yearsToLoad.length ? loadYears(yearsToLoad) : new Promise<HolidayRow[]>(() => {})),
    [yearsToLoad.join(",")],
  );
  const list = useMemo(() => data ?? [], [data]);

  /** Site filter: "All sites" holidays always apply; a chosen site also shows its own. */
  const scoped = useMemo(() => list.filter((h) => !siteFilter || h.siteId === null || h.siteId === siteFilter), [list, siteFilter]);

  const years = thisYear ? [thisYear - 1, thisYear, thisYear + 1, thisYear + 2].map(String) : [];
  const tableRows = useMemo(
    () =>
      scoped
        .filter((h) => !yearFilter || h.date.startsWith(yearFilter))
        .sort((a, b) => a.date.localeCompare(b.date) * sortDir),
    [scoped, yearFilter, sortDir],
  );
  const pageRows = tableRows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const monthCount = scoped.filter((h) => h.date.startsWith(`${ym.year}-${String(ym.month + 1).padStart(2, "0")}`)).length;

  const openForm = (h: HolidayRow | null, date?: string) => {
    setEditing(h);
    setDefaultDate(date);
    setFormKey((k) => k + 1);
    setFormOpen(true);
  };

  const save = async (h: Holiday) => {
    setBusy(true);
    try {
      const body = toCreateHolidayRequest(h);
      if (editing) {
        await updateHoliday(editing.id, body);
        setNotice({ tone: "success", text: `Holiday "${h.name}" updated.` });
      } else {
        await createHoliday(body);
        setNotice({ tone: "success", text: `Holiday "${h.name}" added on ${fmtDate(h.date)}.` });
      }
      setYm(parseYm(h.date));
      setFormOpen(false);
      reload();
    } catch (e) {
      setNotice(errorNotice(e, "Couldn't save the holiday."));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!confirm) return;
    setBusy(true);
    try {
      await deleteHoliday(confirm.id);
      setNotice({ tone: "success", text: `Holiday "${confirm.name}" deleted.` });
      reload();
    } catch (e) {
      setNotice(errorNotice(e, "Couldn't delete the holiday."));
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  };

  const goTo = (h: HolidayRow) => {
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

      <PageNotice notice={notice} onDismiss={() => setNotice(null)} />

      {!data && <LoadState loading={loading || !TODAY} error={error} onRetry={reload} label="holidays" />}

      {data && (

      <div className="grid gap-4 xl:grid-cols-[300px_1fr]">
        <div>
          <UpcomingHolidays holidays={scoped} today={TODAY} onSelect={goTo} />
        </div>

        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
            {view === "month" ? (
              <div className="flex items-center gap-2">
                <div className="flex">
                  <IconButton aria-label="Previous month" onClick={() => setYm(addMonths(ym.year, ym.month, -1))} className="h-9 w-9 rounded-r-none border border-line-strong">
                    <ChevronLeft size={16} />
                  </IconButton>
                  <IconButton aria-label="Next month" onClick={() => setYm(addMonths(ym.year, ym.month, 1))} className="-ml-px h-9 w-9 rounded-l-none border border-line-strong">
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
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </Select>
            )}
            <div className="text-center">
              <h3 className="text-[16px] font-semibold text-ink">
                {view === "month" ? `${MONTHS[ym.month]} ${ym.year}` : yearFilter ? `Holidays ${yearFilter}` : "Holidays"}
              </h3>
              <p className="text-[12px] text-muted">
                {view === "month" ? `${monthCount} holiday${monthCount === 1 ? "" : "s"} this month` : `${tableRows.length} holiday${tableRows.length === 1 ? "" : "s"}`}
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
                        <Td>{h.siteId ? h.siteName ?? "Unknown site" : <Badge tone="blue">All sites</Badge>}</Td>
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
      )}

      <HolidayFormModal
        key={formKey}
        open={formOpen}
        holiday={editing}
        defaultDate={defaultDate}
        existing={list}
        sites={sites}
        onClose={() => setFormOpen(false)}
        onSave={save}
        saving={busy}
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
            <Button variant="danger" onClick={remove} disabled={busy}>
              <Trash2 size={15} /> Delete
            </Button>
          </>
        }
      >
        <p className="text-[14px] text-muted">
          Attendance on this date will no longer be marked Holiday for {confirm?.siteId ? confirm.siteName : "all sites"}. This cannot
          be undone.
        </p>
      </Modal>
    </>
  );
}
