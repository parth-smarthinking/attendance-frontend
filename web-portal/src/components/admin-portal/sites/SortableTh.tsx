"use client";

import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

/** Clickable table header matching ui/Th styling (ui/Th has no onClick). */
export function SortableTh({
  children,
  active,
  dir,
  onClick,
  className,
}: {
  children: ReactNode;
  active: boolean;
  dir: 1 | -1;
  onClick: () => void;
  className?: string;
}) {
  const Icon = !active ? ArrowUpDown : dir === 1 ? ArrowUp : ArrowDown;
  return (
    <th
      onClick={onClick}
      aria-sort={active ? (dir === 1 ? "ascending" : "descending") : "none"}
      className={cn(
        "sticky top-0 cursor-pointer select-none whitespace-nowrap border-b border-line bg-[#f8fafd] px-4 py-3 text-[12px] font-semibold uppercase tracking-wide hover:text-ink",
        active ? "text-ink" : "text-muted",
        className,
      )}
    >
      <span className="inline-flex items-center gap-1">
        {children}
        <Icon size={12} className={active ? "text-primary" : "text-subtle"} />
      </span>
    </th>
  );
}
