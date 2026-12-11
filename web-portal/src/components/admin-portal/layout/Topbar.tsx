"use client";

import { CircleHelp, Search } from "lucide-react";

import { Avatar } from "@/components/shared/ui";
import { useCurrentAdmin } from "@/lib/admin-portal/session";
import { useToday } from "@/lib/today";
import { fmtLongDate, fmtRole } from "@/lib/format";

import { AlertsBell } from "./AlertsBell";
import { DeptScopePicker } from "./DeptScopePicker";

export function Topbar() {
  const TODAY = useToday();
  const admin = useCurrentAdmin();
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-4 border-b border-line bg-white/90 px-6 backdrop-blur">
      <div className="relative w-full max-w-[380px]">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle" />
        <input
          placeholder="Search employees, sites, devices…"
          className="h-10 w-full rounded-[var(--radius-control)] border border-line bg-porcelain pl-9 pr-14 text-sm placeholder:text-subtle focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15"
        />
        <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-line bg-white px-1.5 text-[11px] text-subtle">⌘K</kbd>
      </div>
      <div className="ml-auto flex items-center gap-1.5">
        <DeptScopePicker />
        <span className="mx-3 hidden text-[13px] text-muted xl:block">{TODAY ? fmtLongDate(TODAY) : ""}</span>
        <button suppressHydrationWarning type="button" aria-label="Help" className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-porcelain">
          <CircleHelp size={19} />
        </button>
        <AlertsBell />
        <span className="ml-2 h-8 w-px bg-line" />
        <span className="ml-2 flex items-center gap-2.5">
          <Avatar name={admin.name || "?"} size={34} />
          <span className="hidden leading-tight md:block">
            <span className="block text-[13px] font-semibold">{admin.name}</span>
            <span className="block text-[11.5px] text-muted">{admin.email || fmtRole(admin.role)}</span>
          </span>
        </span>
      </div>
    </header>
  );
}
