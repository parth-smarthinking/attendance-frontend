"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";

import { Avatar } from "@/components/ui";
import { cn } from "@/lib/cn";
import { CURRENT_ADMIN } from "@/lib/session";
import { fmtRole } from "@/lib/format";

import { Logo } from "./Logo";
import { NAV } from "./nav";

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-line bg-white lg:flex">
      <div className="px-5 pb-4 pt-5">
        <Logo />
      </div>
      <nav className="flex-1 overflow-y-auto px-3 pb-4">
        {NAV.map((group) => {
          const items = group.items.filter((i) => !i.roles || i.roles.includes(CURRENT_ADMIN.role));
          if (!items.length) return null;
          return (
            <div key={group.section} className="mt-4 first:mt-1">
              <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-subtle">{group.section}</p>
              {items.map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "mb-0.5 flex h-10 items-center gap-3 rounded-[var(--radius-control)] px-3 text-[14px] font-medium transition-colors",
                      active ? "bg-primary text-white shadow-sm" : "text-muted hover:bg-porcelain hover:text-ink",
                    )}
                  >
                    <Icon size={18} strokeWidth={active ? 2.2 : 1.9} />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>
      <div className="m-3 flex items-center gap-3 rounded-[var(--radius-card)] border border-line bg-porcelain p-3">
        <Avatar name={CURRENT_ADMIN.name} size={36} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13.5px] font-semibold">{CURRENT_ADMIN.name}</p>
          <p className="truncate text-[12px] text-muted">{fmtRole(CURRENT_ADMIN.role)}</p>
        </div>
        <Link href="/login" aria-label="Log out" className="rounded-md p-1.5 text-subtle hover:bg-white hover:text-danger">
          <LogOut size={17} />
        </Link>
      </div>
    </aside>
  );
}

export function SidebarFallback() {
  return <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] border-r border-line bg-white lg:block" />;
}
