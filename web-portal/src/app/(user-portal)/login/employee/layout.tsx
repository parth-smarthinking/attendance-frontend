import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: { absolute: "Employee sign in · WorkTrack" } };

export default function EmployeeLoginLayout({ children }: { children: React.ReactNode }) {
  return <Suspense>{children}</Suspense>;
}
