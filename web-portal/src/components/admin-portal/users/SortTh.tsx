"use client";

import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import type { ReactNode } from "react";

import { Th } from "@/components/shared/ui";

export type SortDir = "asc" | "desc";

/** Clickable table header for (S) columns. */
export function SortTh<K extends string>({
  k,
  sort,
  onSort,
  className,
  children,
}: {
  k: K;
  sort: { key: K; dir: SortDir };
  onSort: (key: K) => void;
  className?: string;
  children: ReactNode;
}) {
  const active = sort.key === k;
  const Icon = !active ? ArrowUpDown : sort.dir === "asc" ? ArrowUp : ArrowDown;
  return (
    <Th className={className}>
      <button
        type="button"
        onClick={() => onSort(k)}
        className={`inline-flex items-center gap-1 uppercase tracking-wide hover:text-ink ${active ? "text-ink" : ""}`}
      >
        {children}
        <Icon size={12} className={active ? "text-primary" : "text-subtle"} />
      </button>
    </Th>
  );
}

export function nextSort<K extends string>(sort: { key: K; dir: SortDir }, key: K): { key: K; dir: SortDir } {
  return sort.key === key ? { key, dir: sort.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" };
}
