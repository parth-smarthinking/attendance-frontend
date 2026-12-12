import { Suspense } from "react";

import { AdminGate } from "@/components/admin-portal/layout/AdminGate";
import { Sidebar, SidebarFallback } from "@/components/admin-portal/layout/Sidebar";
import { Topbar } from "@/components/admin-portal/layout/Topbar";

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen overflow-x-clip">
      <Suspense fallback={<div className="fixed inset-0 z-[100] bg-porcelain" />}>
        <AdminGate />
      </Suspense>
      <Suspense fallback={<SidebarFallback />}>
        <Sidebar />
      </Suspense>
      <div className="lg:pl-[248px]">
        <Topbar />
        <main className="mx-auto max-w-[1440px] px-3 py-4 sm:px-6 sm:py-6">
          <Suspense fallback={<div className="h-64 animate-pulse rounded-[var(--radius-card)] bg-white" />}>{children}</Suspense>
        </main>
      </div>
    </div>
  );
}
