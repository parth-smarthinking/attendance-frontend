import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Admin / HR sign in" };

export default function AdminLoginLayout({ children }: { children: React.ReactNode }) {
  return <Suspense>{children}</Suspense>;
}
