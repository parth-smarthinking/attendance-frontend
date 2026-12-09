"use client";

import { getCurrentAdmin } from "./admin-portal/session";
import { userById } from "./mock-data";

/**
 * Name of whoever approved / acknowledged / closed a Phase 2 item. The demo items were decided
 * by demo users (mock-data); items decided in this session carry the signed-in admin's real id.
 * Goes away once the Phase 2 endpoints return the approver as a UserRef.
 */
export function personName(id: string | null | undefined): string | null {
  if (!id) return null;
  const demo = userById(id)?.fullName;
  if (demo) return demo;
  const admin = getCurrentAdmin();
  return id === admin.id ? admin.name || "You" : null;
}
