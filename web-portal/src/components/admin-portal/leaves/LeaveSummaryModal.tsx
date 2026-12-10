"use client";

import { SlidersHorizontal } from "lucide-react";

import { Button, Modal } from "@/components/shared/ui";
import type { LeaveBalanceRow } from "@/lib/admin-portal/leave-balances";
import { cn } from "@/lib/cn";

import { AdjustmentHistory, balanceTone } from "./LeaveBalanceParts";
import { fmtLeaveNum, isLowBalance, LEDGER } from "./leave-utils";

/** W19 — one employee's leave in plain words: how many days are left and where that number comes from. */
export function LeaveSummaryModal({
  row,
  canAdjust,
  onClose,
  onChange,
}: {
  row: LeaveBalanceRow | null;
  canAdjust: boolean;
  onClose: () => void;
  /** Open "Change balance" for this employee. */
  onChange: () => void;
}) {
  return (
    <Modal
      open={!!row}
      onClose={onClose}
      title={row ? `${row.user.fullName}'s leave` : ""}
      subtitle={row ? `${row.user.employeeCode}${row.department ? ` · ${row.department.name}` : ""} · Year ${row.year}` : undefined}
      width={640}
    >
      {row && <Body row={row} canAdjust={canAdjust} onClose={onClose} onChange={onChange} />}
    </Modal>
  );
}

function Body({ row, canAdjust, onClose, onChange }: { row: LeaveBalanceRow; canAdjust: boolean; onClose: () => void; onChange: () => void }) {
  const tone = balanceTone(row);
  return (
    <>
      <div className="rounded-[var(--radius-control)] border border-line px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p>
            <span className={cn("text-[26px] font-semibold tabular-nums", tone.text)}>{fmtLeaveNum(row.balance)}</span>
            <span className="ml-1.5 text-[14px] text-muted">{row.balance === 1 ? "day" : "days"} of leave left</span>
            {isLowBalance(row) && (
              <span className={cn("ml-3 rounded-full px-2 py-0.5 text-[11.5px] font-medium", tone.soft)}>{row.balance <= 0 ? "Nothing left" : "Running low"}</span>
            )}
          </p>
          {canAdjust && (
            <Button variant="secondary" size="sm" onClick={onChange}>
              <SlidersHorizontal size={14} /> Change balance
            </Button>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <Part label={LEDGER.opening.label} value={fmtLeaveNum(row.opening)} title={LEDGER.opening.help} />
          <Op>+</Op>
          <Part label={LEDGER.credited.label} value={fmtLeaveNum(row.credited)} title={LEDGER.credited.help} />
          <Op>−</Op>
          <Part label={LEDGER.used.label} value={fmtLeaveNum(row.used)} title={LEDGER.used.help} />
          {row.adjusted !== 0 && (
            <>
              <Op>{row.adjusted > 0 ? "+" : "−"}</Op>
              <Part label={LEDGER.adjusted.label} value={fmtLeaveNum(Math.abs(row.adjusted))} title={LEDGER.adjusted.help} />
            </>
          )}
          <Op>=</Op>
          <Part label={LEDGER.balance.label} value={fmtLeaveNum(row.balance)} title={LEDGER.balance.help} strong />
        </div>
      </div>

      <p className="mb-1.5 mt-5 text-[13px] font-medium text-ink">Changes made by HR in {row.year}</p>
      <div className="rounded-[var(--radius-control)] border border-line">
        <AdjustmentHistory userId={row.user.id} year={row.year} />
      </div>

      <div className="-mx-5 -mb-4 mt-5 flex justify-end gap-2 border-t border-line px-5 py-3">
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      </div>
    </>
  );
}

function Part({ label, value, title, strong }: { label: string; value: string; title: string; strong?: boolean }) {
  return (
    <span title={title} className={cn("flex min-w-[78px] flex-col items-center rounded-[6px] px-2 py-1", strong ? "bg-primary-soft" : "bg-porcelain")}>
      <span className={cn("text-[14px] font-semibold tabular-nums", strong ? "text-primary" : "text-ink")}>{value}</span>
      <span className="whitespace-nowrap text-[11px] text-muted">{label}</span>
    </span>
  );
}

function Op({ children }: { children: string }) {
  return <span className="px-0.5 text-[15px] font-semibold text-subtle">{children}</span>;
}
