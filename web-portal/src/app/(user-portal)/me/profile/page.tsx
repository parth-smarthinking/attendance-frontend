"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Briefcase, Building2, CalendarDays, Clock3, Fingerprint, Loader2, LogOut, Mail, MapPin, Phone, ShieldCheck, Smartphone, UserRound } from "lucide-react";

import { PageHeader } from "@/components/shared/layout/PageHeader";
import { Avatar, Badge, Button, Card, CardHeader, KeyValue, Modal } from "@/components/shared/ui";
import { DeviceBadge } from "@/components/shared/ui/status";
import { SelfieImage } from "@/components/admin-portal/SelfieImage";
import { getProfile, signedUrl } from "@/lib/user-portal/api";
import { logoutEmployee } from "@/lib/user-portal/auth";
import { fmtHm, getDeviceUid, refreshStore } from "@/lib/user-portal/store";
import { useAsync } from "@/lib/user-portal/use-async";
import { fmtDate, WEEKDAYS } from "@/lib/format";
import { EmployeeGate } from "@/components/user-portal/EmployeeShell";

/** M9 — Profile: photo, code, department, manager, sites, shift, device status, version, Logout. */
export default function ProfilePage() {
  return (
    <EmployeeGate>
      <ProfilePageScreen />
    </EmployeeGate>
  );
}

function ProfilePageScreen() {
  const router = useRouter();
  const { n } = refreshStore.use();
  const { data: p, error } = useAsync(getProfile, [n]);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    await logoutEmployee(); // AUTH-07: server revokes the refresh token
    router.replace("/login");
  }

  if (!p && error) return <Card className="p-6 text-center text-[14px] text-danger">{error.message}</Card>;
  if (!p) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="My profile" subtitle="Your details as HR has them. Ask HR to correct anything that's wrong." />

      <div className="grid items-start gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
        <Card className="flex flex-col items-center p-6 text-center">
          {p.profile_photo_key ? (
            <SelfieImage storageKey={p.profile_photo_key} name={p.full_name} size={96} sign={signedUrl} className="rounded-full ring-4 ring-primary-soft" />
          ) : (
            <Avatar name={p.full_name} size={96} className="ring-4 ring-primary-soft" />
          )}
          <h2 className="mt-4 text-[20px] font-semibold tracking-tight">{p.full_name}</h2>
          <p className="text-[13.5px] text-muted">{p.designation}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <Badge tone="blue">{p.employee_code}</Badge>
            {p.department && <Badge>{p.department.name}</Badge>}
          </div>
          <div className="mt-6 w-full space-y-1 border-t border-line pt-4 text-left">
            <KeyValue label="Device" value={<DeviceBadge status={p.device?.status ?? null} />} />
            <KeyValue label="App version" value="Web 1.0.0" />
          </div>
          <Button variant="secondary" className="mt-5 w-full text-danger hover:bg-danger-soft" onClick={() => setConfirm(true)}>
            <LogOut size={17} /> Log out
          </Button>
          <p className="mt-3 text-[11.5px] text-subtle">Your location is read when you check in or out, and every 15 minutes while you are checked in.</p>
        </Card>

        <div className="grid items-start gap-5 xl:grid-cols-2">
          <Section title="Work" icon={<Briefcase size={18} />}>
            <Item icon={<Building2 size={17} />} label="Department" value={p.department?.name ?? "–"} />
            <Item icon={<UserRound size={17} />} label="Manager" value={p.manager?.full_name ?? "–"} />
            <Item icon={<Briefcase size={17} />} label="Joined" value={fmtDate(p.date_of_joining)} />
          </Section>

          <Section title="Shift and sites" icon={<Clock3 size={18} />}>
            <Item icon={<Clock3 size={17} />} label="Shift" value={p.shift ? `${p.shift.name} · ${fmtHm(p.shift.start)} – ${fmtHm(p.shift.end)}` : "–"} />
            <Item icon={<CalendarDays size={17} />} label="Week off" value={!p.shift ? "–" : p.shift.week_off_override ? p.shift.week_off_override.map((d) => WEEKDAYS[d]).join(", ") || "None" : "As per shift"} />
            <Item
              icon={<MapPin size={17} />}
              label="Sites"
              value={
                <span className="flex flex-wrap justify-end gap-1.5">
                  {p.sites.map((s) => (
                    <Badge key={s.id} tone={s.is_primary ? "blue" : "grey"}>
                      {s.name}
                      {s.is_primary && " · primary"}
                    </Badge>
                  ))}
                </span>
              }
            />
          </Section>

          <Section title="Contact" icon={<Phone size={18} />}>
            <Item icon={<Phone size={17} />} label="Mobile" value={`${p.phone.slice(0, 3)} ${p.phone.slice(3, 8)} ${p.phone.slice(8)}`} />
            <Item icon={<Mail size={17} />} label="Email" value={p.email ?? "–"} />
          </Section>

          <Section title="This device" icon={<Smartphone size={18} />}>
            <Item icon={<Smartphone size={17} />} label="Device" value={p.device?.model ?? "–"} />
            <Item icon={<ShieldCheck size={17} />} label="Status" value={<DeviceBadge status={p.device?.status ?? null} />} />
            <Item icon={<Fingerprint size={17} />} label="Device ID" value={<span className="font-mono text-[11.5px]">{getDeviceUid().slice(0, 22)}…</span>} />
          </Section>
        </div>
      </div>

      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Log out?"
        width={380}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={signOut} disabled={busy}>
              {busy && <Loader2 size={16} className="animate-spin" />} Log out
            </Button>
          </>
        }
      >
        <p className="text-[14px] text-muted">You&apos;ll need an OTP to sign in again. This device stays registered to you.</p>
      </Modal>
    </div>
  );
}

function Section({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader title={title} icon={icon} />
      <div className="divide-y divide-line">{children}</div>
    </Card>
  );
}

function Item({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 px-5 py-3 text-[13.5px]">
      <span className="text-subtle">{icon}</span>
      <span className="text-muted">{label}</span>
      <span className="ml-auto min-w-0 text-right font-medium text-ink">{value}</span>
    </div>
  );
}
