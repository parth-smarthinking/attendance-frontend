import type { Metadata, Viewport } from "next";
import { Suspense } from "react";

import { EmployeeShell } from "@/components/user-portal/EmployeeShell";

export const metadata: Metadata = {
  title: { absolute: "My attendance · WorkTrack", template: "%s · WorkTrack" },
};

export const viewport: Viewport = { themeColor: "#2864c5", width: "device-width", initialScale: 1, viewportFit: "cover" };

/** Employee self-service pages (BRD 8.1, M4–M9), built for a phone browser. */
export default function EmployeeLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense>
      <EmployeeShell>{children}</EmployeeShell>
    </Suspense>
  );
}
