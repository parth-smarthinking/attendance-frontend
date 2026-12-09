import type { Metadata } from "next";

export const metadata: Metadata = { title: { absolute: "Employee sign in · WorkTrack" } };

export default function EmployeeLoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
