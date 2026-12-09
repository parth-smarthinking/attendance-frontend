"use client";

import { useRef, useState, type DragEvent, type ReactNode } from "react";
import { BriefcaseBusiness, CircleCheck, Clock3, Contact, MapPin, UserRound, X } from "lucide-react";

import { Button, Card, CardHeader, Checkbox, Field, Input, Select, Toggle } from "@/components/shared/ui";
import { cn } from "@/lib/cn";
import { departments, shifts, sites, TODAY, users } from "@/lib/mock-data";
import type { Role, User } from "@/lib/types";

export interface UserFormValues {
  employeeCode: string;
  fullName: string;
  /** 10 digits, without the +91 prefix. */
  phone: string;
  email: string;
  role: Role | "";
  departmentId: string;
  managerId: string;
  designation: string;
  dateOfJoining: string;
  photoUrl: string | null;
  siteIds: string[];
  primarySiteId: string;
  shiftId: string;
  shiftEffectiveFrom: string;
  isAttendanceTracked: boolean;
}

type Errors = Partial<Record<keyof UserFormValues, string>>;

export const ROLE_OPTIONS: { value: Role; label: string }[] = [
  { value: "EMPLOYEE", label: "Employee" },
  { value: "MANAGER", label: "Manager" },
  { value: "ADMIN", label: "Admin" },
  { value: "SUPER_ADMIN", label: "Super Admin" },
];

/** Roles that log in to the web portal and therefore need an email (BRD W8). */
export const EMAIL_REQUIRED_ROLES: Role[] = ["SUPER_ADMIN", "ADMIN", "MANAGER"];

export function valuesFromUser(u?: User): UserFormValues {
  return {
    employeeCode: u?.employeeCode ?? "",
    fullName: u?.fullName ?? "",
    phone: u?.phone.replace(/^\+91/, "") ?? "",
    email: u?.email ?? "",
    role: u?.role ?? "EMPLOYEE",
    departmentId: u?.departmentId ?? "",
    managerId: u?.managerId ?? "",
    designation: u?.designation ?? "",
    dateOfJoining: u?.dateOfJoining ?? "",
    photoUrl: null,
    siteIds: u?.siteIds ?? [],
    primarySiteId: u?.primarySiteId ?? "",
    shiftId: u?.shiftId ?? "",
    shiftEffectiveFrom: TODAY,
    isAttendanceTracked: u?.isAttendanceTracked ?? true,
  };
}

function validate(v: UserFormValues, selfId?: string): Errors {
  const e: Errors = {};
  const others = users.filter((u) => u.id !== selfId);
  if (!v.employeeCode.trim()) e.employeeCode = "Employee code is required";
  else if (others.some((u) => u.employeeCode.toLowerCase() === v.employeeCode.trim().toLowerCase()))
    e.employeeCode = "This employee code is already in use";
  if (!v.fullName.trim()) e.fullName = "Full name is required";
  if (!v.phone.trim()) e.phone = "Phone is required";
  else if (!/^[6-9]\d{9}$/.test(v.phone)) e.phone = "Enter a 10-digit mobile number";
  else if (others.some((u) => u.phone === `+91${v.phone}`)) e.phone = "This phone is already registered to another user";
  if (v.role && EMAIL_REQUIRED_ROLES.includes(v.role) && !v.email.trim()) e.email = "Email is required for Admin and Manager roles";
  else if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) e.email = "Enter a valid email address";
  if (!v.role) e.role = "Role is required";
  if (!v.siteIds.length) e.siteIds = "Select at least one site";
  if (!v.primarySiteId) e.primarySiteId = "Primary site is required";
  else if (!v.siteIds.includes(v.primarySiteId)) e.primarySiteId = "Primary site must be one of the selected sites";
  if (!v.shiftId) e.shiftId = "Shift is required";
  if (!v.shiftEffectiveFrom) e.shiftEffectiveFrom = "Effective from is required";
  return e;
}

/** W8 — create / edit user. Used by /users/new and the Profile tab of /users/[id]. */
export function UserForm({
  user,
  onCancel,
  onSaved,
}: {
  user?: User;
  onCancel: () => void;
  onSaved?: (values: UserFormValues) => void;
}) {
  const isEdit = !!user;
  const [v, setV] = useState<UserFormValues>(() => valuesFromUser(user));
  const [errors, setErrors] = useState<Errors>({});
  const [submitted, setSubmitted] = useState(false);
  const [saved, setSaved] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const set = <K extends keyof UserFormValues>(key: K, value: UserFormValues[K]) => {
    const next = { ...v, [key]: value };
    setV(next);
    setSaved(false);
    if (submitted) setErrors(validate(next, user?.id));
  };

  const toggleSite = (id: string, on: boolean) => {
    const siteIds = on ? [...v.siteIds, id] : v.siteIds.filter((s) => s !== id);
    const primarySiteId = siteIds.includes(v.primarySiteId) ? v.primarySiteId : (siteIds[0] ?? "");
    const next = { ...v, siteIds, primarySiteId };
    setV(next);
    setSaved(false);
    if (submitted) setErrors(validate(next, user?.id));
  };

  const loadPhoto = (file: File | undefined) => {
    if (!file || !file.type.startsWith("image/")) return;
    if (v.photoUrl) URL.revokeObjectURL(v.photoUrl);
    set("photoUrl", URL.createObjectURL(file));
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    loadPhoto(e.dataTransfer.files[0]);
  };

  const submit = () => {
    setSubmitted(true);
    const e = validate(v, user?.id);
    setErrors(e);
    if (Object.keys(e).length) {
      setSaved(false);
      return;
    }
    setSaved(true);
    onSaved?.(v);
  };

  const managers = users.filter((u) => (u.role === "MANAGER" || u.role === "ADMIN") && u.status === "ACTIVE" && u.id !== user?.id);
  const errorCount = Object.keys(errors).length;

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      {saved && (
        <div className="mb-5 flex items-center gap-2.5 rounded-[var(--radius-card)] border border-success/30 bg-success-soft px-4 py-3 text-[13.5px] text-[#0f7a58]">
          <CircleCheck size={18} />
          {isEdit ? "Changes saved." : `User ${v.fullName} created. An SMS with the app link will be sent to +91 ${v.phone}.`}
        </div>
      )}
      {submitted && errorCount > 0 && (
        <div className="mb-5 flex items-center gap-2.5 rounded-[var(--radius-card)] border border-danger/30 bg-danger-soft px-4 py-3 text-[13.5px] text-[#b3343e]">
          <X size={18} />
          Please fix {errorCount} {errorCount === 1 ? "field" : "fields"} highlighted below.
        </div>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-2">
        {/* Personal */}
        <Section icon={<UserRound size={18} />} title="Personal information" subtitle="Basic details and identification">
          <div className="mb-5">
            <span className="mb-1.5 block text-[13px] font-medium text-ink">Profile photo</span>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={onDrop}
                className={cn(
                  "flex h-[120px] w-[120px] shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-dashed bg-porcelain bg-cover bg-center px-4 text-center text-[12.5px] leading-5 text-muted transition-colors",
                  dragOver ? "border-primary bg-primary-soft" : "border-line-strong hover:border-primary",
                )}
                style={v.photoUrl ? { backgroundImage: `url(${v.photoUrl})`, borderStyle: "solid" } : undefined}
              >
                {!v.photoUrl && (
                  <span>
                    Drag &amp; drop a photo or <span className="font-medium text-primary">Browse</span>
                  </span>
                )}
              </button>
              <div className="text-[12.5px] text-muted">
                JPG or PNG, square works best.
                {v.photoUrl && (
                  <button type="button" className="mt-1 block font-medium text-danger hover:underline" onClick={() => set("photoUrl", null)}>
                    Remove photo
                  </button>
                )}
              </div>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => loadPhoto(e.target.files?.[0])} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Employee code" required error={errors.employeeCode}>
              <Input value={v.employeeCode} onChange={(e) => set("employeeCode", e.target.value.toUpperCase())} placeholder="EMP0001" aria-invalid={!!errors.employeeCode} className={errCls(errors.employeeCode)} />
            </Field>
            <Field label="Full name" required error={errors.fullName}>
              <Input value={v.fullName} onChange={(e) => set("fullName", e.target.value)} placeholder="e.g. Priya Patel" className={errCls(errors.fullName)} />
            </Field>
            <Field label="Designation">
              <Input value={v.designation} onChange={(e) => set("designation", e.target.value)} placeholder="e.g. Supervisor" />
            </Field>
            <Field label="Date of joining">
              <Input type="date" value={v.dateOfJoining} onChange={(e) => set("dateOfJoining", e.target.value)} />
            </Field>
          </div>
        </Section>

        {/* Contact */}
        <Section icon={<Contact size={18} />} title="Contact information" subtitle="Used for OTP login and portal access">
          <div className="grid gap-4">
            <Field label="Phone" required error={errors.phone} hint="OTP for the mobile app is sent to this number">
              <div className={cn("flex h-10 overflow-hidden rounded-[var(--radius-control)] border bg-white focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15", errors.phone ? "border-danger" : "border-line-strong")}>
                <span className="flex items-center border-r border-line bg-porcelain px-3 text-sm text-muted">+91</span>
                <input
                  inputMode="numeric"
                  value={v.phone}
                  onChange={(e) => set("phone", e.target.value.replace(/\D/g, "").slice(0, 10))}
                  placeholder="98XXXXXXXX"
                  className="w-full px-3 text-sm text-ink placeholder:text-subtle focus:outline-none"
                />
              </div>
            </Field>
            <Field
              label="Email"
              required={!!v.role && EMAIL_REQUIRED_ROLES.includes(v.role)}
              error={errors.email}
              hint="Required for Admin and Manager roles (web portal login)"
            >
              <Input type="email" value={v.email} onChange={(e) => set("email", e.target.value)} placeholder="name@company.com" className={errCls(errors.email)} />
            </Field>
          </div>
        </Section>

        {/* Employment */}
        <Section icon={<BriefcaseBusiness size={18} />} title="Employment details" subtitle="Role, department and reporting line">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Role" required error={errors.role}>
              <Select value={v.role} onChange={(e) => set("role", e.target.value as Role)} className={errCls(errors.role)}>
                <option value="">Select a role</option>
                {ROLE_OPTIONS.map((r) => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </Select>
            </Field>
            <Field label="Department">
              <Select value={v.departmentId} onChange={(e) => set("departmentId", e.target.value)}>
                <option value="">Select a department</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </Select>
            </Field>
            <Field label="Manager" className="sm:col-span-2" hint="Approves and reviews this person's attendance">
              <Select value={v.managerId} onChange={(e) => set("managerId", e.target.value)}>
                <option value="">No manager</option>
                {managers.map((m) => (
                  <option key={m.id} value={m.id}>{m.fullName} · {m.employeeCode}</option>
                ))}
              </Select>
            </Field>
          </div>
          <div className="mt-5 flex items-start justify-between gap-4 rounded-[var(--radius-control)] border border-line bg-porcelain px-4 py-3">
            <div>
              <p className="text-[13.5px] font-medium text-ink">Attendance tracked</p>
              <p className="mt-0.5 text-[12.5px] text-muted">Off for people who do not punch in (e.g. directors).</p>
            </div>
            <Toggle checked={v.isAttendanceTracked} onChange={(c) => set("isAttendanceTracked", c)} />
          </div>
        </Section>

        {/* Sites & shift */}
        <Section icon={<MapPin size={18} />} title="Sites and shift" subtitle="Where and when this person can punch">
          <div>
            <span className="mb-1.5 block text-[13px] font-medium text-ink">
              Sites<span className="ml-0.5 text-danger">*</span>
            </span>
            <div className={cn("grid gap-2 rounded-[var(--radius-control)] border p-3 sm:grid-cols-2", errors.siteIds ? "border-danger" : "border-line")}>
              {sites.map((s) => (
                <Checkbox
                  key={s.id}
                  checked={v.siteIds.includes(s.id)}
                  onChange={(c) => toggleSite(s.id, c)}
                  label={
                    <span>
                      {s.name} <span className="text-[12px] text-subtle">{s.code}{s.status === "INACTIVE" ? " · inactive" : ""}</span>
                    </span>
                  }
                />
              ))}
            </div>
            {errors.siteIds && <span className="mt-1 block text-[12px] text-danger">{errors.siteIds}</span>}
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Primary site" required error={errors.primarySiteId} className="sm:col-span-2">
              <Select value={v.primarySiteId} onChange={(e) => set("primarySiteId", e.target.value)} disabled={!v.siteIds.length} className={errCls(errors.primarySiteId)}>
                <option value="">{v.siteIds.length ? "Select primary site" : "Select sites first"}</option>
                {sites.filter((s) => v.siteIds.includes(s.id)).map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </Select>
            </Field>
            <Field label={<span className="inline-flex items-center gap-1.5"><Clock3 size={13} className="text-subtle" />Shift</span>} required error={errors.shiftId}>
              <Select value={v.shiftId} onChange={(e) => set("shiftId", e.target.value)} className={errCls(errors.shiftId)}>
                <option value="">Select a shift</option>
                {shifts.filter((s) => s.isActive || s.id === v.shiftId).map((s) => (
                  <option key={s.id} value={s.id}>{s.name} ({s.start}–{s.end})</option>
                ))}
              </Select>
            </Field>
            <Field label="Effective from" required error={errors.shiftEffectiveFrom}>
              <Input type="date" value={v.shiftEffectiveFrom} onChange={(e) => set("shiftEffectiveFrom", e.target.value)} className={errCls(errors.shiftEffectiveFrom)} />
            </Field>
          </div>
        </Section>
      </div>

      <div className="mt-6 flex items-center gap-3">
        <Button type="submit">{isEdit ? "Save changes" : "Create user"}</Button>
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}

const errCls = (err?: string) => (err ? "border-danger focus:border-danger focus:ring-danger/15" : undefined);

function Section({ icon, title, subtitle, children }: { icon: ReactNode; title: string; subtitle: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader icon={icon} title={title} subtitle={subtitle} />
      <div className="p-5">{children}</div>
    </Card>
  );
}
