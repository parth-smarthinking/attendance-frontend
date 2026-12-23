"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowLeft, CalendarDays, Mail, MapPin, Phone, Power, Smartphone, UserX } from "lucide-react";

import { PageHeader } from "@/components/shared/layout/PageHeader";
import { Avatar, Badge, Button, Card, CardHeader, EmptyState, LinkButton, Table, Tabs, Td, Th, Tr } from "@/components/shared/ui";
import { ActiveBadge, DeviceBadge, StatusBadge } from "@/components/shared/ui/status";
import { UserForm } from "@/components/admin-portal/users/UserForm";
import { errorNotice, LoadState, PageNotice, type Notice } from "@/components/admin-portal/PageNotice";
import { UserStatusModal } from "@/components/admin-portal/users/UserStatusModal";
import { FaceTab } from "@/components/admin-portal/face/FaceTab";
import { fmtDate, fmtDateOfIso, fmtDateTime, fmtMinutes, fmtPlatform, fmtRole, fmtTime, fmtWeekday } from "@/lib/format";
import { activateUser, deactivateUser, getUser, toUserRow } from "@/lib/admin-portal/api";
import { useCurrentAdmin } from "@/lib/admin-portal/session";
import { isApiError, type UserDetailDto } from "@/lib/api";
import { useAsync } from "@/lib/use-async";

type Tab = "profile" | "history" | "devices" | "attendance" | "face";

interface HistoryRow {
  kind: "Site" | "Shift";
  name: string;
  detail: string;
  /** Site assignments don't carry dates in the API. */
  from: string | null;
  to: string | null;
}

/** Shift assignments with dates (newest first), then the sites assigned today. */
function historyOf(u: UserDetailDto): HistoryRow[] {
  return [
    ...u.shift_history.map((h) => ({
      kind: "Shift" as const,
      name: h.shift_name,
      detail: h.week_off_override ? "Own week offs" : "",
      from: h.effective_from,
      to: h.effective_to,
    })),
    ...u.sites.map((s) => ({ kind: "Site" as const, name: s.name, detail: s.is_primary ? "Primary site" : "Additional site", from: null, to: null })),
  ];
}

/** W8 — User detail + edit. W18 — Face tab (Admin, Super Admin). */
export default function UserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const justCreated = useSearchParams().get("created") === "1";
  const { data: detail, error, loading, reload } = useAsync(() => getUser(id), [id]);
  const [fresh, setFresh] = useState<UserDetailDto | null>(null);
  const current = fresh?.id === id ? fresh : detail;
  const user = useMemo(() => (current ? toUserRow(current) : undefined), [current]);
  const [tab, setTab] = useState<Tab>("profile");
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const admin = useCurrentAdmin();
  const canFace = admin.role === "SUPER_ADMIN" || admin.role === "ADMIN";
  const notFound = isApiError(error) && (error.code === "NOT_FOUND" || error.code === "VALIDATION_ERROR");

  if (!user && !notFound) {
    return (
      <>
        <PageHeader title="User" breadcrumbs={[{ label: "Users", href: "/users" }, { label: "…" }]} />
        <LoadState loading={loading} error={error} onRetry={reload} label="the user" />
      </>
    );
  }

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

  const d = current!;
  const history = historyOf(d);
  const userDevices = d.device_history;
  const days = d.recent_attendance;
  const active = user.status === "ACTIVE";

  const toggleStatus = async () => {
    setBusy(true);
    try {
      setFresh(await (active ? deactivateUser(user.id) : activateUser(user.id)));
      setNotice({ tone: "success", text: `${user.fullName} was ${active ? "deactivated" : "activated"}.` });
    } catch (e) {
      setNotice(errorNotice(e, "Couldn't change the user's status."));
    } finally {
      setBusy(false);
      setConfirm(false);
    }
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

      <PageNotice notice={notice} onDismiss={() => setNotice(null)} />

      <Card className="mb-6">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-5 max-sm:gap-x-4">
          <Avatar name={user.fullName} size={64} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[20px] font-semibold text-ink">{user.fullName}</h2>
              <ActiveBadge active={active} />
              <Badge tone="blue">{fmtRole(user.role)}</Badge>
              {!user.isAttendanceTracked && <Badge tone="grey">Not tracked</Badge>}
            </div>
            <p className="mt-0.5 text-[13.5px] text-muted">
              {user.employeeCode} · {user.designation || "No designation"} · {user.departmentName ?? "No department"}
            </p>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted">
              <span className="flex items-center gap-1.5"><Phone size={14} className="text-subtle" />{user.phone}</span>
              {user.email && <span className="flex min-w-0 items-center gap-1.5"><Mail size={14} className="shrink-0 text-subtle" /><span className="min-w-0 break-all">{user.email}</span></span>}
              {d.sites.length > 0 && (
                <span className="flex items-center gap-1.5"><MapPin size={14} className="text-subtle" />{(d.sites.find((s) => s.is_primary) ?? d.sites[0]).name}</span>
              )}
              {user.dateOfJoining && <span className="flex items-center gap-1.5"><CalendarDays size={14} className="text-subtle" />Joined {fmtDate(user.dateOfJoining)}</span>}
            </div>
          </div>
          <div className="text-right text-[13px] text-muted max-sm:flex max-sm:w-full max-sm:items-center max-sm:justify-between max-sm:text-left">
            <div className="sm:mb-1"><DeviceBadge status={user.deviceStatus} /></div>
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
            ...(canFace ? [{ value: "face" as const, label: "Face" }] : []),
          ]}
        />
      </Card>

      {tab === "profile" && <UserForm key={user.id} user={user} justCreated={justCreated} onCancel={() => router.push("/users")} onSaved={setFresh} />}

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
              {!history.length && (
                <tr>
                  <Td colSpan={5}>
                    <EmptyState icon={<MapPin size={28} />} title="No sites or shifts yet" text="Assign them in the Profile tab." />
                  </Td>
                </tr>
              )}
              {history.map((r, i) => (
                <Tr key={`${r.kind}-${r.name}-${r.from}-${i}`}>
                  <Td><Badge tone={r.kind === "Site" ? "blue" : "purple"}>{r.kind}</Badge></Td>
                  <Td className="font-medium">{r.name}</Td>
                  <Td className="text-muted">{r.detail}</Td>
                  <Td>{r.from ? fmtDate(r.from) : <span className="text-subtle">–</span>}</Td>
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
                      <span className="font-medium">{d.model ?? "Unknown device"}</span>
                    </span>
                  </Td>
                  <Td className="font-mono text-[12.5px] text-muted">{d.device_uid}</Td>
                  <Td className="text-muted">{fmtPlatform(d.platform)} {d.os_version ?? ""}</Td>
                  <Td className="text-muted">{d.app_version ?? "–"}</Td>
                  <Td>
                    {d.is_rooted || d.is_emulator ? (
                      <Badge tone="red">{d.is_rooted ? "Rooted" : "Emulator"}</Badge>
                    ) : (
                      <span className="text-subtle">–</span>
                    )}
                  </Td>
                  <Td className="text-muted">{fmtDateOfIso(d.created_at)}</Td>
                  <Td className="text-muted">{fmtDateTime(d.last_seen_at)}</Td>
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
                    <span className="font-medium">{fmtDate(d.attendance_date)}</span>
                    <span className="ml-2 text-[12px] text-muted">{fmtWeekday(d.attendance_date)}</span>
                  </Td>
                  <Td>{fmtTime(d.check_in_at)}</Td>
                  <Td>{fmtTime(d.check_out_at)}</Td>
                  <Td>{fmtMinutes(d.worked_minutes)}</Td>
                  <Td>
                    <StatusBadge status={d.status} />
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

      {tab === "face" && canFace && <FaceTab user={user} onNotice={setNotice} />}

      <UserStatusModal user={confirm ? user : null} onClose={() => setConfirm(false)} onConfirm={toggleStatus} busy={busy} />
    </>
  );
}
