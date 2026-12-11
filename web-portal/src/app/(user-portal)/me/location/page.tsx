"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CircleCheck, Loader2, LocateFixed, MapPin, ShieldCheck, ShieldX } from "lucide-react";

import { Button } from "@/components/shared/ui";
import { queryPermission, requestPermission, type PermissionStateX } from "@/lib/user-portal/location";
import { clientEvent } from "@/lib/user-portal/api";
import { employeeNext } from "@/lib/user-portal/auth";
import { sessionStore } from "@/lib/user-portal/store";
import { EmployeeGate } from "@/components/user-portal/EmployeeShell";

/** M5 — Location permission (LOC-01, LOC-03): why we need it, Allow, and how to fix a block. */
export default function LocationPermissionPage() {
  return (
    <EmployeeGate>
      <LocationPermissionPageScreen />
    </EmployeeGate>
  );
}

function LocationPermissionPageScreen() {
  const router = useRouter();
  const [perm, setPerm] = useState<PermissionStateX | "asking" | null>(null);

  useEffect(() => {
    let live = true;
    queryPermission().then((p) => live && setPerm(p));
    return () => {
      live = false;
    };
  }, []);

  function finish() {
    const s = sessionStore.get();
    if (s && !s.locationIntroSeen) sessionStore.set({ ...s, locationIntroSeen: true });
    router.replace(employeeNext());
  }

  async function allow() {
    setPerm("asking");
    const p = await requestPermission();
    setPerm(p);
    if (p === "granted") return finish();
    void clientEvent({ event: "PERMISSION_DENIED", attempt_type: "CHECK_IN", device_time: new Date().toISOString(), details: { screen: "M5" } });
  }

  const denied = perm === "denied";
  const granted = perm === "granted";

  return (
    <div className="flex min-h-screen flex-col px-6 py-10">
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <span className={`flex h-24 w-24 items-center justify-center rounded-full ${denied ? "bg-danger-soft text-danger" : "bg-primary-soft text-primary"}`}>
          {denied ? <ShieldX size={42} /> : <LocateFixed size={42} />}
        </span>
        <h1 className="mt-6 text-[24px] font-semibold tracking-tight">{denied ? "Location is blocked" : "Allow location access"}</h1>
        <p className="mt-2 max-w-[330px] text-[14px] text-muted">
          {denied
            ? "You can't mark attendance until location is allowed for this site."
            : "We check that you are inside your work site when you check in or out. That's the only time your location is read."}
        </p>

        {denied ? (
          <div className="mt-7 w-full max-w-[350px] rounded-[16px] border border-line bg-white p-4 text-left text-[13px] shadow-[var(--shadow-card)]">
            <p className="mb-2 font-semibold text-ink">How to turn it back on</p>
            <ol className="list-decimal space-y-1.5 pl-4 text-muted">
              <li>
                <span className="font-medium text-ink">Chrome (Android):</span> tap the icon left of the address bar → Permissions → Location → Allow.
              </li>
              <li>
                <span className="font-medium text-ink">Safari (iPhone):</span> Settings → Apps → Safari → Location → Allow, or tap “aA” in the address bar → Website Settings.
              </li>
              <li>
                <span className="font-medium text-ink">Chrome or Edge (computer):</span> click the icon left of the address bar → Site settings → Location → Allow, then reload.
              </li>
              <li>
                <span className="font-medium text-ink">Mac:</span> also check System Settings → Privacy &amp; Security → Location Services is on for your browser.
              </li>
              <li>Make sure Location is ON in your phone&apos;s quick settings (or your computer&apos;s), then come back and tap Try again.</li>
            </ol>
          </div>
        ) : (
          <ul className="mt-7 w-full max-w-[350px] space-y-3 text-left text-[13.5px]">
            <Point icon={<MapPin size={17} />} text="Your check-in counts only inside an assigned site." />
            <Point icon={<ShieldCheck size={17} />} text="Location is read at check-in and check-out, and every 15 minutes while you are checked in and this portal is open. Never after you check out." />
            <Point icon={<CircleCheck size={17} />} text="Keep Location ON in your phone settings while you mark attendance." />
          </ul>
        )}
      </div>

      <div className="mx-auto flex w-full max-w-[350px] flex-col gap-2.5">
        {granted ? (
          <Button size="lg" className="rounded-full" onClick={finish}>
            Continue
          </Button>
        ) : (
          <Button size="lg" className="rounded-full" onClick={allow} disabled={perm === "asking" || perm === null}>
            {(perm === "asking" || perm === null) && <Loader2 size={18} className="animate-spin" />}
            {denied ? "Try again" : "Allow location"}
          </Button>
        )}
        {denied && (
          <Button variant="ghost" size="lg" className="rounded-full" onClick={finish}>
            Not now
          </Button>
        )}
      </div>
    </div>
  );
}

function Point({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <li className="flex items-start gap-3 rounded-[14px] bg-white px-4 py-3 shadow-[var(--shadow-card)]">
      <span className="mt-0.5 text-primary">{icon}</span>
      <span className="text-ink">{text}</span>
    </li>
  );
}
