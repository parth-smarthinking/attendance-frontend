import Link from "next/link";
import type { Metadata } from "next";
import { ChevronRight, ShieldCheck, Smartphone } from "lucide-react";

import { AuthShell } from "@/components/shared/auth/AuthShell";

export const metadata: Metadata = { title: "Sign in" };

const OPTIONS = [
  {
    href: "/login/admin",
    icon: ShieldCheck,
    title: "Admin / HR",
    text: "Admins, HR and managers. Manage sites, people, devices and reports.",
    how: "Email and password",
  },
  {
    href: "/login/employee",
    icon: Smartphone,
    title: "Employee",
    text: "Check in and out at your site, and see your attendance history.",
    how: "Mobile number and OTP",
  },
] as const;

/** Sign-in chooser: pick the Admin / HR or the Employee login window. */
export default function LoginChooserPage() {
  return (
    <AuthShell tagline="Attendance">
      <h1 className="text-[30px] font-semibold tracking-tight text-ink">Sign in to WorkTrack</h1>
      <p className="mt-1.5 text-[14px] text-muted">Choose how you want to sign in.</p>

      <div className="mt-9 space-y-4">
        {OPTIONS.map(({ href, icon: Icon, title, text, how }) => (
          <Link
            key={href}
            href={href}
            className="group flex items-center gap-4 rounded-[14px] border border-line-strong bg-white p-5 transition-all hover:border-primary hover:shadow-[0_6px_20px_rgb(40_100_197/0.12)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary transition-colors group-hover:bg-primary group-hover:text-white">
              <Icon size={22} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[16px] font-semibold text-ink">{title}</span>
              <span className="mt-0.5 block text-[13px] leading-[18px] text-muted">{text}</span>
              <span className="mt-2 inline-block rounded-full bg-porcelain px-2.5 py-0.5 text-[11.5px] font-medium text-muted">{how}</span>
            </span>
            <ChevronRight size={20} className="shrink-0 text-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
          </Link>
        ))}
      </div>

      <p className="mt-8 text-center text-[12.5px] text-subtle">Trouble signing in? Contact your HR team.</p>
    </AuthShell>
  );
}
