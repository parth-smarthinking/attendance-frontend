"use client";

import { CircleHelp, Loader2, X } from "lucide-react";

import { IconButton } from "@/components/shared/ui";
import { listLeaveAdjustments } from "@/lib/admin-portal/leave-balances";
import { cn } from "@/lib/cn";
import { fmtDateTime } from "@/lib/format";
import type { LeaveBalance } from "@/lib/types";
import { useAsync } from "@/lib/use-async";

import { fmtDays, fmtLeaveNum, fmtSigned, isLowBalance, LEDGER, totalGiven } from "./leave-utils";

/** Colour of a "days left" number: red at 0, amber when running low, blue otherwise. */
export function balanceTone(b: LeaveBalance) {
  if (!isLowBalance(b)) return { text: "text-primary", soft: "bg-primary-soft text-primary", bar: "bg-primary" };
  return b.balance <= 0
    ? { text: "text-danger", soft: "bg-danger-soft text-[#b3343e]", bar: "bg-danger" }
    : { text: "text-[#a86a10]", soft: "bg-warning-soft text-[#a86a10]", bar: "bg-warning" };
}

/** Simple view cell: "9 days left" and a bar of how much of this year's leave is still available. */
export function BalanceMeter({ b }: { b: LeaveBalance }) {
  const total = totalGiven(b);
  const tone = balanceTone(b);
  const leftPct = total > 0 ? Math.max(0, Math.min(100, (b.balance / total) * 100)) : 0;
  return (
    <div className="w-[150px]" title={`${fmtDays(b.balance)} left · ${fmtLeaveNum(b.used)} taken out of ${fmtLeaveNum(total)}`}>
      <p className="flex items-baseline gap-1">
        <span className={cn("text-[17px] font-semibold tabular-nums", tone.text)}>{fmtLeaveNum(b.balance)}</span>
        <span className="text-[12.5px] text-muted">{b.balance === 1 ? "day" : "days"} left</span>
      </p>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#eef1f5]">
        <div className={cn("h-full rounded-full", tone.bar)} style={{ width: `${leftPct}%` }} />
      </div>
      <p className="mt-1 text-[11.5px] text-muted">
        Taken {fmtLeaveNum(b.used)} of {fmtLeaveNum(total)}
      </p>
    </div>
  );
}

/** Manual changes HR made for one employee in a year, newest first. */
export function AdjustmentHistory({ balance }: { balance: Pick<LeaveBalance, "id" | "userId" | "year"> }) {
  const { id, userId, year } = balance;
  const { data, error } = useAsync(() => listLeaveAdjustments({ id, userId, year }), [id, userId, year]);
  if (error) return <p className="px-4 py-3 text-[13px] text-danger">Couldn&apos;t load the changes.</p>;
  if (!data) {
    return (
      <p className="flex items-center gap-2 px-4 py-3 text-[13px] text-muted">
        <Loader2 size={14} className="animate-spin text-primary" /> Loading…
      </p>
    );
  }
  if (!data.length) return <p className="px-4 py-3 text-[13px] text-muted">HR has not changed this employee&apos;s leave in {year}.</p>;
  return (
    <ul className="max-h-48 divide-y divide-line overflow-y-auto">
      {data.map((a) => (
        <li key={a.id} className="flex items-start gap-3 px-4 py-2.5 text-[13px]">
          <span
            className={cn(
              "mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[12px] font-semibold tabular-nums",
              a.days > 0 ? "bg-success-soft text-[#0f7a58]" : "bg-danger-soft text-[#b3343e]",
            )}
          >
            {fmtSigned(a.days)}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-ink">
              {a.days > 0 ? "Gave" : "Took away"} {fmtDays(Math.abs(a.days))}
            </span>
            <span className="block text-muted">“{a.reason}”</span>
            <span className="block text-[12px] text-subtle">
              by {a.adjustedByName ?? "–"} · {fmtDateTime(a.createdAt)}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Short explanation of the numbers, for people who don't work with leave ledgers every day. */
export function HowBalancesWork({ perYear, onHide }: { perYear: number; onHide: () => void }) {
  return (
    <div className="mb-6 rounded-[var(--radius-card)] border border-primary/20 bg-primary-soft/60 px-5 py-4">
      <div className="flex items-start gap-3">
        <CircleHelp size={20} className="mt-0.5 shrink-0 text-primary" />
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold text-ink">How leave balances work</p>
          <p className="mt-1 text-[13px] text-muted">
            Every employee gets <b className="text-ink">{fmtLeaveNum(perYear)} leaves a year</b>, given in full at the start of the year. The page shows how
            many days each employee <b className="text-ink">has left</b>. Click an employee to see where the number comes from.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[13px]">
            <Chip label={LEDGER.opening.label} value="0" />
            <Op>+</Op>
            <Chip label={LEDGER.credited.label} value={fmtLeaveNum(perYear)} />
            <Op>−</Op>
            <Chip label={LEDGER.used.label} value="6" />
            <Op>±</Op>
            <Chip label={LEDGER.adjusted.label} value="+1" />
            <Op>=</Op>
            <Chip label={LEDGER.balance.label} value={fmtLeaveNum(Math.max(0, perYear - 5))} strong />
          </div>
          <p className="mt-3 text-[12.5px] text-muted">
            Use <b className="text-ink">Change balance</b> only to correct a mistake or give / take away days outside the normal process (for example an extra
            day for working on a holiday, or leave encashed in payroll). Changes are in whole or half days, need a reason, and are saved in the audit log.
          </p>
        </div>
        <IconButton aria-label="Hide this help" title="Hide this help" onClick={onHide} className="-mr-2 -mt-1 h-8 w-8">
          <X size={16} />
        </IconButton>
      </div>
    </div>
  );
}

function Chip({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <span className={cn("flex flex-col items-center rounded-[var(--radius-control)] border px-3 py-1.5", strong ? "border-primary bg-white" : "border-line bg-white")}>
      <span className={cn("text-[15px] font-semibold tabular-nums", strong ? "text-primary" : "text-ink")}>{value}</span>
      <span className="text-[11px] text-muted">{label}</span>
    </span>
  );
}

function Op({ children }: { children: string }) {
  return <span className="text-[16px] font-semibold text-subtle">{children}</span>;
}
