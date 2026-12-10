"use client";

import { useState, type ReactNode } from "react";
import { Minus, MinusCircle, Plus, PlusCircle } from "lucide-react";

import { Button, Modal, Textarea } from "@/components/shared/ui";
import type { LeaveBalanceRow } from "@/lib/admin-portal/leave-balances";
import { cn } from "@/lib/cn";

import { balanceTone } from "./LeaveBalanceParts";
import { fmtDays, fmtLeaveNum } from "./leave-utils";

export interface AdjustInput {
  /** Signed: + gives days, - takes days away. */
  days: number;
  reason: string;
}

type Direction = "give" | "take";

const MAX_DAYS = 30;
/** Smallest change: a quarter day, so one month of leave (1.25) can be given exactly. */
const STEP = 0.25;
const QUICK_DAYS = [
  { days: 0.5, label: "Half day" },
  { days: 1, label: "1 day" },
  { days: 1.25, label: "1.25 · one month" },
  { days: 2, label: "2 days" },
];

/** Ready-made reasons, so HR doesn't have to think of the wording. Editable after picking. */
const REASONS: Record<Direction, string[]> = {
  give: ["Monthly credit missed (1.25)", "Extra day for working on a holiday", "Correcting a mistake", "Joined mid-month (pro-rata)"],
  take: ["Leave encashed in payroll", "Given by mistake", "Leave taken but not applied", "Correcting a mistake"],
};

/**
 * W19 — "Change balance": give or take away leave days for one employee, step by step and in
 * plain words. The reason is required (it goes to the audit log).
 */
export function LeaveAdjustModal({
  row,
  onClose,
  onConfirm,
  busy = false,
}: {
  row: LeaveBalanceRow | null;
  onClose: () => void;
  onConfirm: (input: AdjustInput) => void;
  busy?: boolean;
}) {
  return (
    <Modal
      open={!!row}
      onClose={onClose}
      title="Change leave balance"
      subtitle={row ? `${row.user.fullName} · ${row.user.employeeCode} · Year ${row.year}` : undefined}
      width={580}
    >
      {/* Keyed body so the form resets for each employee. */}
      {row && <Body key={`${row.user.id}-${row.year}`} row={row} onClose={onClose} onConfirm={onConfirm} busy={busy} />}
    </Modal>
  );
}

function Body({ row, onClose, onConfirm, busy }: { row: LeaveBalanceRow; onClose: () => void; onConfirm: (input: AdjustInput) => void; busy: boolean }) {
  const [direction, setDirection] = useState<Direction>("give");
  const [days, setDays] = useState(1);
  const [reason, setReason] = useState("");
  const [tried, setTried] = useState(false);

  // Quarter-day steps (1.25 = one month of leave).
  const takeable = Math.floor(row.balance / STEP) * STEP;
  const maxDays = direction === "take" ? Math.min(MAX_DAYS, takeable) : MAX_DAYS;
  const after = row.balance + (direction === "give" ? days : -days);
  const nothingToTake = direction === "take" && takeable <= 0;
  const reasonMissing = reason.trim().length < 3;
  const firstName = row.user.fullName.split(" ")[0];

  const pickDirection = (d: Direction) => {
    setDirection(d);
    if (d === "take") setDays((n) => Math.max(STEP, Math.min(n, takeable)));
  };
  const step = (delta: number) => setDays((n) => Math.min(maxDays, Math.max(STEP, n + delta)));

  const submit = () => {
    setTried(true);
    if (!reasonMissing && !nothingToTake && days > 0 && days <= maxDays) {
      onConfirm({ days: direction === "give" ? days : -days, reason: reason.trim() });
    }
  };

  return (
    <>
      <div className="mb-4 flex items-center justify-between rounded-[var(--radius-control)] border border-line px-4 py-2.5 text-[13.5px]">
        <span className="text-muted">{firstName} has now</span>
        <span className={cn("font-semibold", balanceTone(row).text)}>{fmtDays(row.balance)} left</span>
      </div>

      <Step n={1} title="Give or take away days?">
        <div className="grid grid-cols-2 gap-2">
          <Choice
            on={direction === "give"}
            onClick={() => pickDirection("give")}
            icon={<PlusCircle size={20} />}
            tone="green"
            title="Give extra days"
            text="e.g. worked on a holiday, fixing a mistake"
          />
          <Choice
            on={direction === "take"}
            onClick={() => pickDirection("take")}
            icon={<MinusCircle size={20} />}
            tone="amber"
            title="Take away days"
            text="e.g. leave encashed, days given by mistake"
          />
        </div>
      </Step>

      <Step n={2} title="How many days?">
        {nothingToTake ? (
          <p className="rounded-[var(--radius-control)] bg-danger-soft px-3 py-2.5 text-[13px] text-[#b3343e]">
            {firstName} has no leave left, so there is nothing to take away.
          </p>
        ) : (
          <>
          <div className="mb-2 flex flex-wrap gap-1.5">
            {QUICK_DAYS.map((q) => (
              <button
                key={q.days}
                type="button"
                disabled={q.days > maxDays}
                onClick={() => setDays(q.days)}
                className={cn(
                  "rounded-full border px-3 py-1 text-[12.5px] transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                  days === q.days ? "border-primary bg-primary-soft text-primary" : "border-line-strong bg-white text-muted hover:text-ink",
                )}
              >
                {q.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <div className="inline-flex items-center rounded-[var(--radius-control)] border border-line-strong bg-white">
              <button type="button" aria-label="Fewer days" disabled={days <= STEP} onClick={() => step(-STEP)} className="flex h-10 w-10 items-center justify-center text-muted hover:text-ink disabled:opacity-30">
                <Minus size={16} />
              </button>
              <span className="min-w-[92px] border-x border-line-strong text-center text-[15px] font-semibold tabular-nums leading-10">{fmtDays(days)}</span>
              <button type="button" aria-label="More days" disabled={days >= maxDays} onClick={() => step(STEP)} className="flex h-10 w-10 items-center justify-center text-muted hover:text-ink disabled:opacity-30">
                <Plus size={16} />
              </button>
            </div>
            <span className="text-[12.5px] text-muted">Steps of 0.25 day{direction === "take" ? ` · up to ${fmtLeaveNum(maxDays)}` : ""}</span>
          </div>
          </>
        )}
      </Step>

      <Step n={3} title="Why?">
        <div className="mb-2 flex flex-wrap gap-1.5">
          {REASONS[direction].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setReason(r)}
              className={cn(
                "rounded-full border px-3 py-1 text-[12.5px] transition-colors",
                reason === r ? "border-primary bg-primary-soft text-primary" : "border-line-strong bg-white text-muted hover:text-ink",
              )}
            >
              {r}
            </button>
          ))}
        </div>
        <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Pick a reason above or write your own" className="min-h-[64px]" />
        {tried && reasonMissing ? (
          <p className="mt-1 text-[12px] text-danger">Please say why (at least 3 characters).</p>
        ) : (
          <p className="mt-1 text-[12px] text-muted">Saved in the audit log.</p>
        )}
      </Step>

      {!nothingToTake && (
        <div className={cn("mt-1 rounded-[var(--radius-control)] px-4 py-3 text-[13.5px]", direction === "give" ? "bg-success-soft text-[#0f7a58]" : "bg-warning-soft text-[#a86a10]")}>
          After this change, <b>{firstName}</b> will have <b>{fmtDays(after)}</b> of leave left <span className="opacity-80">(now {fmtLeaveNum(row.balance)})</span>.
        </div>
      )}

      <div className="-mx-5 -mb-4 mt-5 flex justify-end gap-2 border-t border-line px-5 py-3">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button variant={direction === "give" ? "success" : "primary"} disabled={busy || nothingToTake} onClick={submit}>
          {direction === "give" ? `Give ${fmtDays(days)}` : `Take away ${fmtDays(days)}`}
        </Button>
      </div>
    </>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="mb-4">
      <p className="mb-2 flex items-center gap-2 text-[13.5px] font-semibold text-ink">
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-white">{n}</span>
        {title}
      </p>
      {children}
    </section>
  );
}

function Choice({ on, onClick, icon, tone, title, text }: { on: boolean; onClick: () => void; icon: ReactNode; tone: "green" | "amber"; title: string; text: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={cn(
        "flex items-start gap-2.5 rounded-[var(--radius-control)] border px-3 py-2.5 text-left transition-colors",
        on
          ? tone === "green"
            ? "border-success bg-success-soft ring-2 ring-success/15"
            : "border-warning bg-warning-soft ring-2 ring-warning/15"
          : "border-line-strong hover:bg-porcelain",
      )}
    >
      <span className={cn("mt-0.5", tone === "green" ? "text-success" : "text-warning")}>{icon}</span>
      <span>
        <span className="block text-[13.5px] font-semibold text-ink">{title}</span>
        <span className="block text-[12px] text-muted">{text}</span>
      </span>
    </button>
  );
}
