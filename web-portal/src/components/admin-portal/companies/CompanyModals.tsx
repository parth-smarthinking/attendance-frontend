"use client";

import { useState, type FormEvent } from "react";
import { CircleAlert } from "lucide-react";

import { Button, Field, Input, Modal } from "@/components/shared/ui";
import { CompanyFieldError } from "@/lib/admin-portal/companies";
import { errorMessage, type CreateCompanyRequest } from "@/lib/api";
import type { Company } from "@/lib/types";

type FieldKey = "code" | "name" | "employee_code" | "full_name" | "phone" | "email";
type Errors = Partial<Record<FieldKey, string>>;

const EMPTY = { code: "", name: "", employee_code: "", full_name: "", phone: "+91", email: "" };

function check(v: typeof EMPTY): Errors {
  const e: Errors = {};
  if (!/^[A-Za-z0-9_-]{2,20}$/.test(v.code.trim())) e.code = "2 to 20 letters, digits, - or _, e.g. WTL.";
  if (v.name.trim().length < 2) e.name = "Enter the company name.";
  if (!/^[A-Za-z0-9_-]{1,30}$/.test(v.employee_code.trim())) e.employee_code = "Letters, digits, - or _ (at most 30).";
  if (v.full_name.trim().length < 2) e.full_name = "Enter the full name.";
  if (!/^\+91\d{10}$/.test(v.phone.trim())) e.phone = "Use +91 followed by 10 digits.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) e.email = "Enter a valid email.";
  return e;
}

/** W23 Create company: code, name and the first Super Admin. Mount with a fresh `key` each time it opens. */
export function CreateCompanyModal({ open, onClose, onSave }: { open: boolean; onClose: () => void; onSave: (body: CreateCompanyRequest) => Promise<void> }) {
  const [v, setV] = useState(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: FieldKey, value: string) => {
    setV((x) => ({ ...x, [k]: value }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found = check(v);
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      await onSave({
        code: v.code.trim().toUpperCase(),
        name: v.name.trim(),
        super_admin: { employee_code: v.employee_code.trim(), full_name: v.full_name.trim(), phone: v.phone.trim(), email: v.email.trim() },
      });
    } catch (err) {
      if (err instanceof CompanyFieldError) setErrors({ [err.field]: err.message });
      else setFormError(errorMessage(err, "The company couldn't be created. Try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      width={600}
      title="New company"
      subtitle="The first Super Admin then sets up the company's sites, shifts, departments and people"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="create-company" disabled={busy}>
            {busy ? "Creating…" : "Create company"}
          </Button>
        </>
      }
    >
      <form id="create-company" onSubmit={submit} noValidate className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-[160px_1fr]">
          <Field label="Code" required error={errors.code} hint="Short and unique, e.g. WTL">
            <Input value={v.code} onChange={(e) => set("code", e.target.value.toUpperCase())} maxLength={20} autoFocus />
          </Field>
          <Field label="Name" required error={errors.name}>
            <Input value={v.name} onChange={(e) => set("name", e.target.value)} maxLength={120} />
          </Field>
        </div>

        <div>
          <p className="mb-3 text-[13px] font-semibold uppercase tracking-wide text-muted">First Super Admin</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Emp code" required error={errors.employee_code}>
              <Input value={v.employee_code} onChange={(e) => set("employee_code", e.target.value)} maxLength={30} />
            </Field>
            <Field label="Full name" required error={errors.full_name}>
              <Input value={v.full_name} onChange={(e) => set("full_name", e.target.value)} maxLength={120} />
            </Field>
            <Field label="Phone" required error={errors.phone} hint="+91XXXXXXXXXX">
              <Input value={v.phone} onChange={(e) => set("phone", e.target.value.replace(/[^\d+]/g, ""))} maxLength={13} inputMode="tel" />
            </Field>
            <Field label="Email" required error={errors.email}>
              <Input type="email" value={v.email} onChange={(e) => set("email", e.target.value)} maxLength={150} />
            </Field>
          </div>
          <p className="mt-3 text-[12.5px] leading-5 text-muted">Employee code, phone and email must be unique across all companies.</p>
        </div>

        {formError && (
          <div role="alert" className="flex items-start gap-2 rounded-[var(--radius-control)] border border-danger/30 bg-danger-soft px-3 py-2.5 text-[13px] text-[#b3343e]">
            <CircleAlert size={16} className="mt-0.5 shrink-0" />
            {formError}
          </div>
        )}
      </form>
    </Modal>
  );
}

/** Rename a company. Mount with a fresh `key` each time it opens. */
export function RenameCompanyModal({ company, onClose, onSave }: { company: Company | null; onClose: () => void; onSave: (c: Company, name: string) => Promise<void> }) {
  const [name, setName] = useState(company?.name ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const unchanged = name.trim() === company?.name;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!company || unchanged) return;
    if (name.trim().length < 2) return setError("Enter the company name.");
    setBusy(true);
    try {
      await onSave(company, name.trim());
    } catch (err) {
      setError(errorMessage(err, "The company couldn't be renamed. Try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={!!company}
      onClose={onClose}
      title="Rename company"
      subtitle={company ? `Code ${company.code} stays the same` : undefined}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="rename-company" disabled={busy || unchanged}>
            {busy ? "Saving…" : "Save"}
          </Button>
        </>
      }
    >
      <form id="rename-company" onSubmit={submit} noValidate>
        <Field label="Name" required error={error}>
          <Input
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError(null);
            }}
            maxLength={120}
            autoFocus
          />
        </Field>
      </form>
    </Modal>
  );
}

/** Confirm Deactivate / Activate. */
export function CompanyStatusModal({ company, busy, onClose, onConfirm }: { company: Company | null; busy: boolean; onClose: () => void; onConfirm: (c: Company) => void }) {
  const deactivate = !!company?.isActive;
  return (
    <Modal
      open={!!company}
      onClose={onClose}
      title={deactivate ? "Deactivate company?" : "Activate company?"}
      subtitle={company ? `${company.name} · ${company.code}` : undefined}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant={deactivate ? "danger" : "success"} onClick={() => company && onConfirm(company)} disabled={busy}>
            {deactivate ? "Deactivate" : "Activate"}
          </Button>
        </>
      }
    >
      <p className="text-[13.5px] leading-6 text-muted">
        {deactivate
          ? `${company?.people != null ? `The ${company.people}` : "The"} people in this company lose access to the app and portal. Their data is kept, and you can activate the company again at any time.`
          : "People in this company can sign in and punch again."}
      </p>
    </Modal>
  );
}
