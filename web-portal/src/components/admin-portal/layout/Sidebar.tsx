"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { LogOut, X } from "lucide-react";

import { Avatar } from "@/components/shared/ui";
import { cn } from "@/lib/cn";
import { logoutAdmin, useCurrentAdmin } from "@/lib/admin-portal/session";
import { fmtRole } from "@/lib/format";

import { Logo } from "@/components/shared/layout/Logo";
import { NAV } from "./nav";

/* The slide-in menu on phones and tablets: opened from the top bar's menu button. */
let menuOpen = false;
const listeners = new Set<() => void>();
export function setMobileMenu(open: boolean) {
  menuOpen = open;
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const useMobileMenu = () => useSyncExternalStore(subscribe, () => menuOpen, () => false);

/** Desktop: a fixed sidebar. Below 1024px: the same menu as a drawer, closed by a link, the backdrop or Escape. */
export function Sidebar() {
  const open = useMobileMenu();
  const pathname = usePathname();
  useEffect(() => setMobileMenu(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMobileMenu(false);
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open]);
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-line bg-white lg:flex">
        <SidebarBody />
      </aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-ink/40" onClick={() => setMobileMenu(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-[280px] max-w-[85vw] flex-col bg-white shadow-xl">
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setMobileMenu(false)}
              className="absolute right-3 top-4 rounded-md p-1.5 text-muted hover:bg-porcelain"
            >
              <X size={20} />
            </button>
            <SidebarBody />
          </aside>
        </div>
      )}
    </>
  );
}

function SidebarBody() {
  const pathname = usePathname();
  const router = useRouter();
  const admin = useCurrentAdmin();
  return (
    <>
      <div className="px-5 pb-4 pt-5">
        <Logo />
      </div>
      <nav className="flex-1 overflow-y-auto px-3 pb-4">
        {NAV.map((group) => {
          const items = group.items.filter((i) => !i.roles || i.roles.includes(admin.role));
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
        <Avatar name={admin.name || "?"} size={36} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13.5px] font-semibold">{admin.name}</p>
          <p className="truncate text-[12px] text-muted">{fmtRole(admin.role)}</p>
        </div>
        <button suppressHydrationWarning
          type="button"
          aria-label="Log out"
          title="Log out"
          onClick={async () => {
            await logoutAdmin();
            router.replace("/login/admin");
          }}
          className="rounded-md p-1.5 text-subtle hover:bg-white hover:text-danger"
        >
          <LogOut size={17} />
        </button>
      </div>
    </>
  );
}

export function SidebarFallback() {
  return <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] border-r border-line bg-white lg:block" />;
}
