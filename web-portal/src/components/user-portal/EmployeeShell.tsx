"use client";

import { usePings } from "@/lib/user-portal/pings";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Bell, CalendarDays, Clock3, LayoutDashboard, LogOut, UserRound } from "lucide-react";

import { Logo } from "@/components/shared/layout/Logo";
import { Avatar } from "@/components/shared/ui";
import { cn } from "@/lib/cn";
import { logoutEmployee } from "@/lib/user-portal/auth";
import { sessionStore, useHydrated } from "@/lib/user-portal/store";

import { useNow } from "./ui";

const NAV = [
  { href: "/me", label: "Dashboard", short: "Home", icon: LayoutDashboard },
  { href: "/me/attendance", label: "My attendance", short: "Attendance", icon: CalendarDays },
  { href: "/me/profile", label: "My profile", short: "Profile", icon: UserRound },
] as const;

/** Pre-entry steps shown full screen, without the portal chrome. */
const BARE = ["/me/device-pending", "/me/location"];

const isActive = (pathname: string, href: string) =>
  href === "/me" ? pathname === "/me" || pathname === "/me/punch" : pathname.startsWith(href);

/**
 * Employee portal frame, matching the admin portal: fixed sidebar and top bar on desktop,
 * compact top bar and bottom tabs on phones.
 */
export function EmployeeShell({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  const session = sessionStore.use();
  const pathname = usePathname();
  const router = useRouter();
  const bare = BARE.includes(pathname);
  // In-shift location pings while any employee page is open (PING-01).
  usePings(hydrated && !!session && session.deviceStatus === "APPROVED");

  async function signOut() {
    await logoutEmployee();
    router.replace("/login/employee");
  }

  if (bare) {
    return (
      <div className="min-h-screen bg-porcelain">
        <div className="mx-auto max-w-[520px]">{children}</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-line bg-white lg:flex">
        <div className="px-5 pb-4 pt-5">
          <Logo tagline="Employee" />
        </div>
        <nav className="flex-1 overflow-y-auto px-3 pb-4">
          <p className="mt-1 px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-subtle">My work</p>
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "mb-0.5 flex h-10 items-center gap-3 rounded-[var(--radius-control)] px-3 text-[14px] font-medium transition-colors",
                  active ? "bg-primary text-white shadow-sm" : "text-muted hover:bg-porcelain hover:text-ink",
                )}
              >
                <Icon size={18} strokeWidth={active ? 2.2 : 1.9} />
                {label}
              </Link>
            );
          })}
        </nav>
        {hydrated && session && (
          <div className="m-3 flex items-center gap-3 rounded-[var(--radius-card)] border border-line bg-porcelain p-3">
            <Avatar name={session.fullName} size={36} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13.5px] font-semibold">{session.fullName}</p>
              <p className="truncate text-[12px] text-muted">{session.employeeCode}</p>
            </div>
            <button type="button" onClick={signOut} aria-label="Log out" className="rounded-md p-1.5 text-subtle hover:bg-white hover:text-danger">
              <LogOut size={17} />
            </button>
          </div>
        )}
      </aside>

      <div className="lg:pl-[248px]">
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center gap-4 border-b border-line bg-white/90 px-4 backdrop-blur sm:px-6">
          <Link href="/me" aria-label="Home" className="lg:hidden">
            <Logo tagline="Employee" />
          </Link>
          {hydrated && <Clock />}
          <div className="ml-auto flex items-center gap-1.5">
            <button type="button" aria-label="Notifications" className="relative flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-porcelain">
              <Bell size={19} />
            </button>
            {hydrated && session && (
              <>
                <span className="ml-2 hidden h-8 w-px bg-line sm:block" />
                <Link href="/me/profile" className="ml-2 flex items-center gap-2.5">
                  <Avatar name={session.fullName} size={34} />
                  <span className="hidden leading-tight md:block">
                    <span className="block text-[13px] font-semibold">{session.fullName}</span>
                    <span className="block text-[11.5px] text-muted">{session.employeeCode}</span>
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={signOut}
                  title="Log out"
                  className="ml-3 flex h-9 items-center gap-1.5 rounded-full border border-line px-3 text-[13px] font-medium text-muted transition-colors hover:border-danger/40 hover:bg-danger-soft hover:text-danger"
                >
                  <LogOut size={16} />
                  <span className="hidden sm:inline">Log out</span>
                </button>
              </>
            )}
          </div>
        </header>

        <main className="mx-auto max-w-[1440px] px-4 pb-28 pt-5 sm:px-6 lg:pb-8 lg:pt-6">{children}</main>
      </div>

      {/* Phone bottom tabs */}
      <nav className="fixed inset-x-0 bottom-0 z-20 flex h-[68px] border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        {NAV.map(({ href, short, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              className={cn("flex flex-1 flex-col items-center justify-center gap-1 text-[11.5px] font-medium", active ? "text-primary" : "text-subtle hover:text-ink")}
            >
              <span className={cn("flex h-7 w-12 items-center justify-center rounded-full", active && "bg-primary-soft")}>
                <Icon size={20} strokeWidth={active ? 2.4 : 2} />
              </span>
              {short}
            </Link>
          );
        })}
      </nav>

    </div>
  );
}

const clockFmt = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  weekday: "long",
  day: "numeric",
  month: "long",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

/** Live IST clock in the top bar (desktop). */
function Clock() {
  const now = useNow(10_000);
  return (
    <span className="hidden items-center gap-2 text-[13.5px] text-muted lg:flex">
      <Clock3 size={16} className="text-subtle" />
      {clockFmt.format(now)}
    </span>
  );
}

/**
 * Wraps each /me page. Sends the visitor to /login/employee without a session and holds an
 * unapproved device on M4 (DEV-04). Renders a skeleton until the browser has the session, so
 * the page itself (which reads localStorage, the clock and the camera) only runs client-side.
 */
export function EmployeeGate({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  const session = sessionStore.use();
  const pathname = usePathname();
  const router = useRouter();

  const redirect = !hydrated
    ? null
    : !session
      ? `/login/employee?next=${encodeURIComponent(pathname + window.location.search)}`
      : session.deviceStatus !== "APPROVED" && pathname !== "/me/device-pending"
        ? "/me/device-pending"
        : null;

  useEffect(() => {
    if (redirect) router.replace(redirect);
  }, [redirect, router]);

  if (!hydrated || !session || redirect) return <PageSkeleton />;
  return <>{children}</>;
}

function PageSkeleton() {
  return (
    <div className="space-y-5" aria-busy>
      <div className="h-12 w-72 animate-pulse rounded-[12px] bg-white" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-[var(--radius-card)] bg-white" />
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="h-80 animate-pulse rounded-[var(--radius-card)] bg-white" />
        <div className="h-80 animate-pulse rounded-[var(--radius-card)] bg-white" />
      </div>
    </div>
  );
}
