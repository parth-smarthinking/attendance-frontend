import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";
import type { ReactNode } from "react";

export function PageHeader({
  title,
  subtitle,
  breadcrumbs,
  actions,
  homeHref = "/dashboard",
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  breadcrumbs?: { label: string; href?: string }[];
  actions?: ReactNode;
  /** Where the breadcrumb home icon goes (employee pages use /me). */
  homeHref?: string;
}) {
  return (
    <div className="mb-5 sm:mb-6">
      {breadcrumbs && (
        <nav className="mb-2 flex flex-wrap items-center gap-1.5 text-[13px] text-muted">
          <Link href={homeHref} className="hover:text-primary" aria-label="Home">
            <Home size={14} />
          </Link>
          {breadcrumbs.map((b) => (
            <span key={b.label} className="flex items-center gap-1.5">
              <ChevronRight size={13} className="text-subtle" />
              {b.href ? (
                <Link href={b.href} className="hover:text-primary">
                  {b.label}
                </Link>
              ) : (
                <span className="font-medium text-primary">{b.label}</span>
              )}
            </span>
          ))}
        </nav>
      )}
      <div className="flex flex-wrap items-end justify-between gap-3 sm:gap-4">
        <div className="min-w-0">
          <h1 className="text-[22px] font-semibold leading-7 sm:text-[26px] sm:leading-8 tracking-tight text-ink">{title}</h1>
          {subtitle && <p className="mt-1 text-[14px] text-muted">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}
