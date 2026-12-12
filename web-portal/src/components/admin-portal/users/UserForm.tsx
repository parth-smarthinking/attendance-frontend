"use client";

import { useRef, useState, type DragEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { BriefcaseBusiness, CircleCheck, Clock3, Contact, MapPin, UserRound, X } from "lucide-react";

import { Button, Card, CardHeader, Checkbox, Field, Input, Select, Toggle } from "@/components/shared/ui";
import { cn } from "@/lib/cn";
import {
  assignUserShift,
  createUser,
  listUsers,
  replaceUserSites,
  updateUser,
  uploadUserPhoto,
} from "@/lib/admin-portal/api";
import { useRefData } from "@/lib/admin-portal/ref-data";
import { listGroups } from "@/lib/admin-portal/groups";
import { useCurrentAdmin } from "@/lib/admin-portal/session";
import { errorMessage, isApiError, type UserDetailDto } from "@/lib/api";
import { todayIso, useToday } from "@/lib/today";
import { useAsync } from "@/lib/use-async";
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
  groupId: string;
  designation: string;
  dateOfJoining: string;
  photoUrl: string | null;
  /** The picked image, uploaded after the user is saved. */
  photoFile: File | null;
  /** Web roles only. Required when creating one; blank on edit keeps the current password. */
  password: string;
  siteIds: string[];
  primarySiteId: string;
  shiftId: string;
  shiftEffectiveFrom: string;
  isAttendanceTracked: boolean;
}

type Errors = Partial<Record<keyof UserFormValues, string>>;

export const ROLE_OPTIONS: { value: Role; label: string }[] = [
  { value: "EMPLOYEE", label: "Employee" },
  { value: "ADMIN", label: "Admin" },
  { value: "SUPER_ADMIN", label: "Super Admin" },
];

/** Roles that log in to the web portal and therefore need an email (BRD W8). */
export const EMAIL_REQUIRED_ROLES: Role[] = ["SUPER_ADMIN", "ADMIN"];

/** Next business day: a shift change can't rewrite a day that already started. */
const tomorrowIso = () => todayIso(new Date(Date.now() + 86_400_000));

export function valuesFromUser(u?: User): UserFormValues {
  return {
    employeeCode: u?.employeeCode ?? "",
    fullName: u?.fullName ?? "",
    phone: u?.phone.replace(/^\+91/, "") ?? "",
    email: u?.email ?? "",
    role: u?.role ?? "EMPLOYEE",
    departmentId: u?.departmentId ?? "",
    managerId: u?.managerId ?? "",
    groupId: u?.groupId ?? "",
    designation: u?.designation ?? "",
    dateOfJoining: u?.dateOfJoining ?? "",
    photoUrl: null,
    photoFile: null,
    password: "",
    siteIds: u?.siteIds ?? [],
    primarySiteId: u?.primarySiteId ?? "",
    shiftId: u?.shiftId ?? "",
    // Filled in on the client (the date isn't read while prerendering): today for a new user,
    // tomorrow for a change to an existing one.
    shiftEffectiveFrom: "",
    isAttendanceTracked: u?.isAttendanceTracked ?? true,
  };
}

const STRONG_PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{10,72}$/;

function validate(v: UserFormValues, isEdit: boolean): Errors {
  const e: Errors = {};
  if (!v.employeeCode.trim()) e.employeeCode = "Employee code is required";
  else if (!/^[A-Za-z0-9_-]{1,30}$/.test(v.employeeCode.trim())) e.employeeCode = "Up to 30 letters, digits, - or _";
  if (!v.fullName.trim()) e.fullName = "Full name is required";
  if (!v.phone.trim()) e.phone = "Phone is required";
  else if (!/^[6-9]\d{9}$/.test(v.phone)) e.phone = "Enter a 10-digit mobile number";
  if (v.role && EMAIL_REQUIRED_ROLES.includes(v.role) && !v.email.trim()) e.email = "Email is required for admins";
  else if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) e.email = "Enter a valid email address";
  if (!v.role) e.role = "Role is required";
  const webRole = !!v.role && EMAIL_REQUIRED_ROLES.includes(v.role);
  if (webRole && !isEdit && !v.password) e.password = "Set a password for portal sign-in";
  else if (webRole && v.password && !STRONG_PASSWORD.test(v.password))
    e.password = "At least 10 characters with upper case, lower case and a digit";
  // The backend needs sites and a shift for tracked employees; anyone else may have none.
  const needsPlace = v.isAttendanceTracked && v.role === "EMPLOYEE";
  if (needsPlace && !v.siteIds.length) e.siteIds = "Select at least one site";
  if (v.siteIds.length && !v.primarySiteId) e.primarySiteId = "Primary site is required";
  else if (v.primarySiteId && !v.siteIds.includes(v.primarySiteId)) e.primarySiteId = "Primary site must be one of the selected sites";
  if (needsPlace && !v.shiftId) e.shiftId = "Shift is required";
  if (v.shiftId && !v.shiftEffectiveFrom) e.shiftEffectiveFrom = "Effective from is required";
  return e;
}

/** Server errors name fields in snake_case; show them next to the matching input. */
const FIELD_OF: Record<string, keyof UserFormValues> = {
  employee_code: "employeeCode",
  full_name: "fullName",
  phone: "phone",
  email: "email",
  role: "role",
  password: "password",
  site_ids: "siteIds",
  primary_site_id: "primarySiteId",
  shift_id: "shiftId",
  shift_effective_from: "shiftEffectiveFrom",
  effective_from: "shiftEffectiveFrom",
  photo: "photoUrl",
};

function serverFieldErrors(e: unknown): Errors {
  if (!isApiError(e)) return {};
  const fields = (e.details as { fields?: (string | { field: string; message: string })[] }).fields ?? [];
  const out: Errors = {};
  for (const f of fields) {
    const name = typeof f === "string" ? f : f.field;
    const key = FIELD_OF[name];
    if (key) out[key] = typeof f === "string" ? e.message : f.message;
  }
  return out;
}

const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));

/** W8 — create / edit user. Used by /users/new and the Profile tab of /users/[id]. */
export function UserForm({
  user,
  onCancel,
  onSaved,
  justCreated = false,
}: {
  user?: User;
  onCancel: () => void;
  /** After a successful save of an existing user, with the fresh record. */
  onSaved?: (u: UserDetailDto) => void;
  /** Show the "created" message (the new-user page opens the user's page once saved). */
  justCreated?: boolean;
}) {
  const router = useRouter();
  const isEdit = !!user;
  const today = useToday();
  const { departments, sites, shifts } = useRefData();
  const { data: allUsers } = useAsync(listUsers, []);
  const { data: groups } = useAsync(listGroups, []);
  const isSuperAdmin = useCurrentAdmin().role === "SUPER_ADMIN";
  const [v, setV] = useState<UserFormValues>(() => valuesFromUser(user));
  const [initial] = useState(v);
  const [errors, setErrors] = useState<Errors>({});
  const [submitted, setSubmitted] = useState(false);
  const [saved, setSaved] = useState(justCreated);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const effectiveFrom = v.shiftEffectiveFrom || (today ? (isEdit ? tomorrowIso() : today) : "");
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const set = <K extends keyof UserFormValues>(key: K, value: UserFormValues[K]) => {
    const next = { ...v, [key]: value };
    setV(next);
    setSaved(false);
    if (submitted) setErrors(validate({ ...next, shiftEffectiveFrom: next.shiftEffectiveFrom || effectiveFrom }, isEdit));
  };

  const toggleSite = (id: string, on: boolean) => {
    const siteIds = on ? [...v.siteIds, id] : v.siteIds.filter((s) => s !== id);
    const primarySiteId = siteIds.includes(v.primarySiteId) ? v.primarySiteId : (siteIds[0] ?? "");
    const next = { ...v, siteIds, primarySiteId };
    setV(next);
    setSaved(false);
    if (submitted) setErrors(validate({ ...next, shiftEffectiveFrom: next.shiftEffectiveFrom || effectiveFrom }, isEdit));
  };

  const loadPhoto = (file: File | undefined) => {
    if (!file || !file.type.startsWith("image/")) return;
    if (v.photoUrl) URL.revokeObjectURL(v.photoUrl);
    setV({ ...v, photoUrl: URL.createObjectURL(file), photoFile: file });
    setSaved(false);
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    loadPhoto(e.dataTransfer.files[0]);
  };

  /**
   * Create: one POST /users with sites and shift. Edit: PATCH the profile, then PUT /sites and
   * POST /shifts only when those changed. A picked photo is uploaded last.
   */
  const submit = async () => {
    setSubmitted(true);
    setSaveError("");
    const values = { ...v, shiftEffectiveFrom: effectiveFrom };
    const e = validate(values, isEdit);
    setErrors(e);
    if (Object.keys(e).length) {
      setSaved(false);
      return;
    }
    const role = values.role as Role;
    const webRole = EMAIL_REQUIRED_ROLES.includes(role);
    const profile = {
      employee_code: values.employeeCode.trim(),
      full_name: values.fullName.trim(),
      phone: `+91${values.phone}`,
      email: values.email.trim() || null,
      role,
      department_id: values.departmentId || null,
      // an Admin's employees are always their own (the server sets it); only a Super Admin chooses
      ...(isSuperAdmin ? { manager_id: role === "EMPLOYEE" ? values.managerId || null : null } : {}),
      ...(role === "EMPLOYEE" ? { group_id: values.groupId || null } : {}),
      designation: values.designation.trim() || null,
      date_of_joining: values.dateOfJoining || null,
      is_attendance_tracked: values.isAttendanceTracked,
      ...(webRole && values.password ? { password: values.password } : {}),
    };
    setSaving(true);
    try {
      let saved: UserDetailDto;
      if (!user) {
        saved = await createUser({
          ...profile,
          ...(values.siteIds.length ? { site_ids: values.siteIds, primary_site_id: values.primarySiteId } : {}),
          ...(values.shiftId ? { shift_id: values.shiftId, shift_effective_from: values.shiftEffectiveFrom } : {}),
        });
      } else {
        saved = await updateUser(user.id, profile);
        if (!sameSet(values.siteIds, initial.siteIds) || values.primarySiteId !== initial.primarySiteId) {
          saved = await replaceUserSites(user.id, {
            site_ids: values.siteIds,
            ...(values.primarySiteId ? { primary_site_id: values.primarySiteId } : {}),
          });
        }
        if (values.shiftId && values.shiftId !== initial.shiftId) {
          saved = await assignUserShift(user.id, { shift_id: values.shiftId, effective_from: values.shiftEffectiveFrom });
        }
      }
      if (values.photoFile) {
        try {
          saved = await uploadUserPhoto(saved.id, values.photoFile);
        } catch (err) {
          setSaveError(`Saved, but the photo wasn't uploaded: ${errorMessage(err)}`);
        }
      }
      if (!user) {
        router.replace(`/users/${saved.id}?created=1`);
        return;
      }
      setV((cur) => ({ ...cur, password: "", photoFile: null }));
      setSaved(true);
      onSaved?.(saved);
    } catch (err) {
      setErrors(serverFieldErrors(err));
      setSaveError(errorMessage(err, "Couldn't save the user."));
      setSaved(false);
    } finally {
      setSaving(false);
    }
  };

  const admins = (allUsers ?? []).filter((u) => u.role === "ADMIN" && u.status === "ACTIVE" && u.id !== user?.id);
  // an Admin may only create employees; a Super Admin also creates admins
  const roleOptions = ROLE_OPTIONS.filter((r) => isSuperAdmin || r.value === "EMPLOYEE" || r.value === v.role);
  // groups belong to the admin the person works under (for an Admin: their own)
  const groupOwner = isSuperAdmin ? v.managerId : (user?.managerId ?? "");
  const groupOptions = (groups ?? []).filter((g) => !isSuperAdmin || g.owner.id === groupOwner);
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
          {justCreated && !submitted ? `User ${v.fullName} created. They can sign in with OTP on +91 ${v.phone}.` : "Changes saved."}
        </div>
      )}
      {saveError && (
        <div role="alert" className="mb-5 flex items-center gap-2.5 rounded-[var(--radius-card)] border border-danger/30 bg-danger-soft px-4 py-3 text-[13.5px] text-[#b3343e]">
          <X size={18} />
          {saveError}
        </div>
      )}
      {submitted && errorCount > 0 && !saveError && (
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
                  <button type="button" className="mt-1 block font-medium text-danger hover:underline" onClick={() => setV({ ...v, photoUrl: null, photoFile: null })}>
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
              hint="Required for admins (web portal login)"
            >
              <Input type="email" value={v.email} onChange={(e) => set("email", e.target.value)} placeholder="name@company.com" className={errCls(errors.email)} />
            </Field>
            {!!v.role && EMAIL_REQUIRED_ROLES.includes(v.role) && (
              <Field
                label={isEdit ? "New password" : "Password"}
                required={!isEdit}
                error={errors.password}
                hint={isEdit ? "Leave blank to keep the current password" : "For web portal sign-in. 10+ characters with upper case, lower case and a digit"}
              >
                <Input
                  type="password"
                  autoComplete="new-password"
                  value={v.password}
                  onChange={(e) => set("password", e.target.value)}
                  className={errCls(errors.password)}
                />
              </Field>
            )}
          </div>
        </Section>

        {/* Employment */}
        <Section icon={<BriefcaseBusiness size={18} />} title="Employment details" subtitle="Role, department, admin and group">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Role" required error={errors.role}>
              <Select value={v.role} onChange={(e) => set("role", e.target.value as Role)} className={errCls(errors.role)}>
                <option value="">Select a role</option>
                {roleOptions.map((r) => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </Select>
            </Field>
            <Field label="Department">
              <Select value={v.departmentId} onChange={(e) => set("departmentId", e.target.value)}>
                <option value="">Select a department</option>
                {departments.filter((d) => d.isActive !== false || d.id === v.departmentId).map((d) => (
                  <option key={d.id} value={d.id}>{d.name}{d.isActive === false ? " (inactive)" : ""}</option>
                ))}
              </Select>
            </Field>
            {v.role === "EMPLOYEE" && isSuperAdmin && (
              <Field label="Works under (Admin)" hint="This admin sees and tracks them, and approves their requests">
                <Select value={v.managerId} onChange={(e) => setV((cur) => ({ ...cur, managerId: e.target.value, groupId: "" }))}>
                  <option value="">No admin (Super Admins only)</option>
                  {admins.map((m) => (
                    <option key={m.id} value={m.id}>{m.fullName} · {m.employeeCode}</option>
                  ))}
                </Select>
              </Field>
            )}
            {v.role === "EMPLOYEE" && (
              <Field label="Group" hint={isSuperAdmin && !v.managerId ? "Pick an admin first: groups belong to an admin" : "One of the admin's groups, e.g. a team or project"}>
                <Select value={v.groupId} onChange={(e) => set("groupId", e.target.value)} disabled={isSuperAdmin && !v.managerId}>
                  <option value="">No group</option>
                  {groupOptions.map((g) => (
                    <option key={g.id} value={g.id}>{g.name}</option>
                  ))}
                </Select>
              </Field>
            )}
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
              Sites{v.isAttendanceTracked && v.role === "EMPLOYEE" && <span className="ml-0.5 text-danger">*</span>}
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
            <Field label="Primary site" required={v.siteIds.length > 0} error={errors.primarySiteId} className="sm:col-span-2">
              <Select value={v.primarySiteId} onChange={(e) => set("primarySiteId", e.target.value)} disabled={!v.siteIds.length} className={errCls(errors.primarySiteId)}>
                <option value="">{v.siteIds.length ? "Select primary site" : "Select sites first"}</option>
                {sites.filter((s) => v.siteIds.includes(s.id)).map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </Select>
            </Field>
            <Field label={<span className="inline-flex items-center gap-1.5"><Clock3 size={13} className="text-subtle" />Shift</span>} required={v.isAttendanceTracked && v.role === "EMPLOYEE"} error={errors.shiftId}>
              <Select value={v.shiftId} onChange={(e) => set("shiftId", e.target.value)} className={errCls(errors.shiftId)}>
                <option value="">Select a shift</option>
                {shifts.filter((s) => s.isActive || s.id === v.shiftId).map((s) => (
                  <option key={s.id} value={s.id}>{s.name} ({s.start}–{s.end})</option>
                ))}
              </Select>
            </Field>
            <Field label="Effective from" required={!!v.shiftId} error={errors.shiftEffectiveFrom} hint={isEdit ? "A new shift applies from this date" : undefined}>
              <Input type="date" value={effectiveFrom} onChange={(e) => set("shiftEffectiveFrom", e.target.value)} className={errCls(errors.shiftEffectiveFrom)} />
            </Field>
          </div>
        </Section>
      </div>

      <div className="mt-6 flex items-center gap-3">
        <Button type="submit" disabled={saving}>{saving ? "Saving…" : isEdit ? "Save changes" : "Create user"}</Button>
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
