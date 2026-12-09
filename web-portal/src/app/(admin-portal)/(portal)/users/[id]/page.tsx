"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, CalendarDays, Mail, MapPin, Phone, Power, Smartphone, UserX } from "lucide-react";

import { PageHeader } from "@/components/shared/layout/PageHeader";
import { Avatar, Badge, Button, Card, CardHeader, EmptyState, LinkButton, Table, Tabs, Td, Th, Tr } from "@/components/shared/ui";
import { ActiveBadge, DeviceBadge, StatusBadge } from "@/components/shared/ui/status";
import { UserForm, type UserFormValues } from "@/components/admin-portal/users/UserForm";
import { UserStatusModal } from "@/components/admin-portal/users/UserStatusModal";
import { fmtDate, fmtDateOfIso, fmtDateTime, fmtMinutes, fmtPlatform, fmtRole, fmtTime, fmtWeekday } from "@/lib/format";
import { attendanceDays, deptById, devices, shiftById, siteById, userById } from "@/lib/mock-data";
import type { User } from "@/lib/types";

type Tab = "profile" | "history" | "devices" | "attendance";

interface HistoryRow {
  kind: "Site" | "Shift";
  name: string;
  detail: string;
  from: string;
  to: string | null;
}

function initialHistory(u: User): HistoryRow[] {
  const shift = shiftById(u.shiftId);
  return [
    ...u.siteIds.map((id) => ({
      kind: "Site" as const,
      name: siteById(id)?.name ?? id,
      detail: id === u.primarySiteId ? "Primary site" : "Additional site",
      from: u.dateOfJoining,
      to: null,
    })),
    { kind: "Shift", name: shift?.name ?? "–", detail: shift ? `${shift.start}–${shift.end}` : "", from: u.dateOfJoining, to: null },
  ];
}

/** W8 — User detail + edit. */
export default function UserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const seed = userById(id);
  const [user, setUser] = useState<User | undefined>(seed);
  const [tab, setTab] = useState<Tab>("profile");
  const [confirm, setConfirm] = useState(false);
  const [history, setHistory] = useState<HistoryRow[]>(() => (seed ? initialHistory(seed) : []));

  if (!user) {
    return (
      <>
        <PageHeader title="User not found" breadcrumbs={[{ label: "Users", href: "/users" }, { label: "Not found" }]} />
        <Card>
          <EmptyState icon={<UserX size={28} />} title="This user does not exist" text={`No user with id "${id}". It may have been removed.`} />
          <div className="flex justify-center pb-10">
            <LinkButton href="/users" variant="secondary">
              <ArrowLeft size={16} /> Back to users
            </LinkButton>
          </div>
        </Card>
      </>
    );
  }

  const userDevices = devices.filter((d) => d.userId === user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const days = attendanceDays.filter((d) => d.userId === user.id).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);
  const active = user.status === "ACTIVE";

  const onSaved = (v: UserFormValues) => {
    const today = v.shiftEffectiveFrom;
    let h = history;
    if (v.shiftId !== user.shiftId) {
      const s = shiftById(v.shiftId);
      h = [
        { kind: "Shift", name: s?.name ?? "–", detail: s ? `${s.start}–${s.end}` : "", from: today, to: null },
        ...h.map((r) => (r.kind === "Shift" && !r.to ? { ...r, to: today } : r)),
      ];
    }
    const added = v.siteIds.filter((s) => !user.siteIds.includes(s));
    const removed = user.siteIds.filter((s) => !v.siteIds.includes(s));
    h = [
      ...added.map((sid) => ({ kind: "Site" as const, name: siteById(sid)?.name ?? sid, detail: sid === v.primarySiteId ? "Primary site" : "Additional site", from: today, to: null })),
      ...h.map((r) => (r.kind === "Site" && !r.to && removed.some((sid) => siteById(sid)?.name === r.name) ? { ...r, to: today } : r)),
    ];
    setHistory(h);
    setUser({
      ...user,
      employeeCode: v.employeeCode,
      fullName: v.fullName,
      phone: `+91${v.phone}`,
      email: v.email || null,
      role: v.role || user.role,
      departmentId: v.departmentId,
      managerId: v.managerId || null,
      designation: v.designation,
      dateOfJoining: v.dateOfJoining,
      siteIds: v.siteIds,
      primarySiteId: v.primarySiteId,
      shiftId: v.shiftId,
      isAttendanceTracked: v.isAttendanceTracked,
    });
  };

  return (
    <>
      <PageHeader
        title="Edit user"
        breadcrumbs={[{ label: "Users", href: "/users" }, { label: user.fullName }]}
        actions={
          <Button variant={active ? "danger" : "success"} onClick={() => setConfirm(true)}>
            <Power size={16} /> {active ? "Deactivate" : "Activate"}
          </Button>
        }
      />

      <Card className="mb-6">
        <div className="flex flex-wrap items-center gap-5 px-5 py-5">
          <Avatar name={user.fullName} size={64} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[20px] font-semibold text-ink">{user.fullName}</h2>
              <ActiveBadge active={active} />
              <Badge tone="blue">{fmtRole(user.role)}</Badge>
              {!user.isAttendanceTracked && <Badge tone="grey">Not tracked</Badge>}
            </div>
            <p className="mt-0.5 text-[13.5px] text-muted">
              {user.employeeCode} · {user.designation || "No designation"} · {deptById(user.departmentId)?.name ?? "No department"}
            </p>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted">
              <span className="flex items-center gap-1.5"><Phone size={14} className="text-subtle" />{user.phone}</span>
              {user.email && <span className="flex items-center gap-1.5"><Mail size={14} className="text-subtle" />{user.email}</span>}
              <span className="flex items-center gap-1.5"><MapPin size={14} className="text-subtle" />{siteById(user.primarySiteId)?.name}</span>
              <span className="flex items-center gap-1.5"><CalendarDays size={14} className="text-subtle" />Joined {fmtDate(user.dateOfJoining)}</span>
            </div>
          </div>
          <div className="text-right text-[13px] text-muted">
            <div className="mb-1"><DeviceBadge status={user.deviceStatus} /></div>
            Last login {fmtDateTime(user.lastLoginAt)}
          </div>
        </div>
        <Tabs
          className="px-5"
          value={tab}
          onChange={setTab}
          tabs={[
            { value: "profile", label: "Profile" },
            { value: "history", label: "Sites & shift history", count: history.length },
            { value: "devices", label: "Device history", count: userDevices.length },
            { value: "attendance", label: "Last 30 days attendance" },
          ]}
        />
      </Card>

      {tab === "profile" && <UserForm key={user.id} user={user} onCancel={() => router.push("/users")} onSaved={onSaved} />}

      {tab === "history" && (
        <Card>
          <CardHeader title="Sites and shift history" subtitle="Assignments with effective dates" />
          <Table>
            <thead>
              <tr>
                <Th>Type</Th>
                <Th>Name</Th>
                <Th>Detail</Th>
                <Th>From</Th>
                <Th>To</Th>
              </tr>
            </thead>
            <tbody>
              {history.map((r, i) => (
                <Tr key={`${r.kind}-${r.name}-${r.from}-${i}`}>
                  <Td><Badge tone={r.kind === "Site" ? "blue" : "purple"}>{r.kind}</Badge></Td>
                  <Td className="font-medium">{r.name}</Td>
                  <Td className="text-muted">{r.detail}</Td>
                  <Td>{fmtDate(r.from)}</Td>
                  <Td>{r.to ? fmtDate(r.to) : <Badge tone="green" dot>Current</Badge>}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </Card>
      )}

      {tab === "devices" && (
        <Card>
          <CardHeader title="Device history" subtitle="Phones registered by this user" actions={<LinkButton href="/devices" variant="secondary" size="sm">Open devices</LinkButton>} />
          <Table>
            <thead>
              <tr>
                <Th>Device</Th>
                <Th>Device ID</Th>
                <Th>OS</Th>
                <Th>App version</Th>
                <Th>Flags</Th>
                <Th>Registered</Th>
                <Th>Last seen</Th>
                <Th>Status</Th>
                <Th>Remark</Th>
              </tr>
            </thead>
            <tbody>
              {userDevices.map((d) => (
                <Tr key={d.id}>
                  <Td>
                    <span className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-soft text-primary"><Smartphone size={16} /></span>
                      <span className="font-medium">{d.model}</span>
                    </span>
                  </Td>
                  <Td className="font-mono text-[12.5px] text-muted">{d.deviceUid}</Td>
                  <Td className="text-muted">{fmtPlatform(d.platform)} {d.osVersion}</Td>
                  <Td className="text-muted">{d.appVersion}</Td>
                  <Td>
                    {d.isRooted || d.isEmulator ? (
                      <Badge tone="red">{d.isRooted ? "Rooted" : "Emulator"}</Badge>
                    ) : (
                      <span className="text-subtle">–</span>
                    )}
                  </Td>
                  <Td className="text-muted">{fmtDateOfIso(d.createdAt)}</Td>
                  <Td className="text-muted">{fmtDateTime(d.lastSeenAt)}</Td>
                  <Td><DeviceBadge status={d.status} /></Td>
                  <Td className="text-muted">{d.remark ?? "–"}</Td>
                </Tr>
              ))}
              {!userDevices.length && (
                <tr>
                  <Td colSpan={9}>
                    <EmptyState icon={<Smartphone size={28} />} title="No devices yet" text="The device is registered on the first app login." />
                  </Td>
                </tr>
              )}
            </tbody>
          </Table>
        </Card>
      )}

      {tab === "attendance" && (
        <Card>
          <CardHeader title="Last 30 days attendance" subtitle={`${days.length} days recorded`} />
          <Table>
            <thead>
              <tr>
                <Th>Date</Th>
                <Th>In</Th>
                <Th>Out</Th>
                <Th>Worked</Th>
                <Th>Status</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {days.map((d) => (
                <Tr key={d.id}>
                  <Td>
                    <span className="font-medium">{fmtDate(d.date)}</span>
                    <span className="ml-2 text-[12px] text-muted">{fmtWeekday(d.date)}</span>
                  </Td>
                  <Td>{fmtTime(d.checkInAt)}</Td>
                  <Td>
                    {fmtTime(d.checkOutAt)}
                    {d.isAutoCheckout && <Badge tone="purple" className="ml-2">Auto</Badge>}
                  </Td>
                  <Td>{fmtMinutes(d.workedMinutes)}</Td>
                  <Td>
                    <StatusBadge status={d.status} />
                    {d.isManuallyEdited && <Badge tone="grey" className="ml-2">Edited</Badge>}
                  </Td>
                  <Td className="text-right">
                    <Link href={`/attendance/${d.id}`} className="text-[13px] font-medium text-primary hover:underline">View day</Link>
                  </Td>
                </Tr>
              ))}
              {!days.length && (
                <tr>
                  <Td colSpan={6}>
                    <EmptyState icon={<CalendarDays size={28} />} title="No attendance yet" text={user.isAttendanceTracked ? "Nothing recorded in the last 30 days." : "Attendance is not tracked for this user."} />
                  </Td>
                </tr>
              )}
            </tbody>
          </Table>
        </Card>
      )}

      <UserStatusModal
        user={confirm ? user : null}
        onClose={() => setConfirm(false)}
        onConfirm={(u) => {
          setUser({ ...u, status: u.status === "ACTIVE" ? "INACTIVE" : "ACTIVE" });
          setConfirm(false);
        }}
      />
    </>
  );
}
