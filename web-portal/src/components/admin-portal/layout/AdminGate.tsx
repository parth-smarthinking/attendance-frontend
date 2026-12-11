"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { adminSessionStore, refreshAdminProfile } from "@/lib/admin-portal/session";
import { useHydrated } from "@/lib/local-store";

/**
 * Keeps signed-out visitors out of the admin pages. The pages still render underneath (Next
 * needs every segment rendered), but a cover hides them until a session is confirmed; without
 * one the visitor goes to /login/admin and comes back here after signing in.
 */
export function AdminGate() {
  const hydrated = useHydrated();
  const session = adminSessionStore.use();
  const signedIn = !!session;
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // Keep the page's filters (?from=…) so the visitor lands exactly where they were.
    if (hydrated && !signedIn) router.replace(`/login/admin?next=${encodeURIComponent(pathname + window.location.search)}`);
  }, [hydrated, signedIn, pathname, router]);

  // Fresh profile (name, email, role) once per visit; also proves the session still works.
  useEffect(() => {
    if (hydrated && signedIn) void refreshAdminProfile();
  }, [hydrated, signedIn]);

  if (hydrated && signedIn) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-porcelain" aria-busy="true">
      <Loader2 size={28} className="animate-spin text-primary" aria-label="Checking your session" />
    </div>
  );
}
