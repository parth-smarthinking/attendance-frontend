import { Suspense } from "react";

import { Sidebar, SidebarFallback } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <Suspense fallback={<SidebarFallback />}>
        <Sidebar />
      </Suspense>
      <div className="lg:pl-[248px]">
        <Topbar />
        <main className="mx-auto max-w-[1440px] px-6 py-6">
          <Suspense fallback={<div className="h-64 animate-pulse rounded-[var(--radius-card)] bg-white" />}>{children}</Suspense>
        </main>
      </div>
    </div>
  );
}
