"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Hourglass, Loader2, LogOut, RefreshCcw } from "lucide-react";

import { Button } from "@/components/shared/ui";
import { getToday } from "@/lib/user-portal/api";
import { logoutEmployee } from "@/lib/user-portal/auth";
import { describeBrowser, getDeviceUid, sessionStore } from "@/lib/user-portal/store";
import { EmployeeGate } from "@/components/user-portal/EmployeeShell";

/** M4 — Device pending (DEV-03/04): shown until an admin approves this device. */
export default function DevicePendingPage() {
  return (
    <EmployeeGate>
      <DevicePendingPageScreen />
    </EmployeeGate>
  );
}

function DevicePendingPageScreen() {
  const router = useRouter();
  const session = sessionStore.use();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const rejected = session?.deviceStatus === "REJECTED" || session?.deviceStatus === "REVOKED";

  async function refresh() {
    setBusy(true);
    setMsg(null);
    const t = await getToday();
    const s = sessionStore.get();
    if (s && t.device_status) sessionStore.set({ ...s, deviceStatus: t.device_status });
    if (t.device_status === "APPROVED") return router.replace(s?.locationIntroSeen ? "/me" : "/me/location");
    setMsg("Still waiting for approval. Try again in a little while.");
    setBusy(false);
  }

  async function signOut() {
    await logoutEmployee();
    router.replace("/login/employee");
  }

  return (
    <div className="flex min-h-screen flex-col px-6 py-10">
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <span className="flex h-24 w-24 items-center justify-center rounded-full bg-warning-soft text-warning">
          <Hourglass size={40} />
        </span>
        <h1 className="mt-6 text-[24px] font-semibold tracking-tight">{rejected ? "Device not allowed" : "Waiting for approval"}</h1>
        <p className="mt-2 max-w-[320px] text-[14px] text-muted">
          {rejected
            ? "Your admin has not allowed this device. Contact HR to use a different phone or browser."
            : "This is a new device for your account. Your admin needs to approve it before you can mark attendance."}
        </p>

        <div className="mt-7 w-full max-w-[340px] rounded-[16px] border border-line bg-white p-4 text-left text-[13px] shadow-[var(--shadow-card)]">
          <div className="flex justify-between gap-3 py-1">
            <span className="text-muted">Device</span>
            <span className="font-medium">{describeBrowser().label}</span>
          </div>
          <div className="flex justify-between gap-3 py-1">
            <span className="text-muted">Device ID</span>
            <span className="truncate font-mono text-[11.5px]">{getDeviceUid().slice(0, 22)}…</span>
          </div>
          <div className="flex justify-between gap-3 py-1">
            <span className="text-muted">Signed in as</span>
            <span className="font-medium">{session?.fullName}</span>
          </div>
        </div>
        <p className="mt-4 max-w-[320px] text-[12px] text-subtle">
          Use the same browser every time. Clearing browser data or switching browsers registers a new device.
        </p>
        {msg && <p className="mt-4 text-[13px] text-[#a86a10]">{msg}</p>}
      </div>

      <div className="mx-auto flex w-full max-w-[340px] flex-col gap-2.5">
        <Button size="lg" className="rounded-full" onClick={refresh} disabled={busy}>
          {busy ? <Loader2 size={18} className="animate-spin" /> : <RefreshCcw size={18} />} Refresh
        </Button>
        <Button variant="ghost" size="lg" className="rounded-full" onClick={signOut}>
          <LogOut size={18} /> Log out
        </Button>
      </div>
    </div>
  );
}
