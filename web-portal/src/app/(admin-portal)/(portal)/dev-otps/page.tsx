"use client";

import { useEffect, useState } from "react";
import { Check, Copy, KeyRound, Lock, RefreshCw } from "lucide-react";

import { PageHeader } from "@/components/shared/layout/PageHeader";
import { Badge, Button, Card, PersonCell, Table, Td, Th, Tr } from "@/components/shared/ui";
import { LoadState } from "@/components/admin-portal/PageNotice";
import { listDevOtps, type DevOtp } from "@/lib/admin-portal/api";
import { useCurrentAdmin } from "@/lib/admin-portal/session";
import { useAsync } from "@/lib/use-async";

const REFRESH_MS = 5_000;

const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

/**
 * DEV ONLY — login OTPs while the backend has no real SMS provider (SMS_PROVIDER=console).
 * Super Admin only. Refreshes every 5 s. With real SMS configured the API returns 404 and
 * this page shows that it is switched off.
 */
export default function DevOtpsPage() {
  const admin = useCurrentAdmin();
  const allowed = admin.role === "SUPER_ADMIN";
  const { data, error, loading, reload } = useAsync(() => (allowed ? listDevOtps() : Promise.resolve([] as DevOtp[])), [allowed]);

  useEffect(() => {
    if (!allowed) return;
    const t = setInterval(reload, REFRESH_MS);
    return () => clearInterval(t);
  }, [allowed, reload]);

  const header = (
    <PageHeader
      title="Login OTPs"
      subtitle="Development only: OTPs sent to the mobile app while real SMS is off. Refreshes every 5 seconds."
      breadcrumbs={[{ label: "Login OTPs" }]}
      actions={
        allowed && (
          <Button variant="secondary" onClick={reload}>
            <RefreshCw size={15} /> Refresh
          </Button>
        )
      }
    />
  );

  if (!allowed) {
    return (
      <>
        {header}
        <Card className="flex flex-col items-center gap-3 px-6 py-12 text-center">
          <Lock size={26} className="text-muted" />
          <p className="text-[14px] font-medium text-ink">Only Super Admin can see login OTPs.</p>
        </Card>
      </>
    );
  }

  if (!data) {
    return (
      <>
        {header}
        <LoadState loading={loading} error={error} onRetry={reload} label="login OTPs" />
      </>
    );
  }

  return (
    <>
      {header}
      <div className="mb-6 flex items-start gap-3 rounded-[var(--radius-card)] border border-warning/30 bg-warning-soft px-4 py-3 text-[13.5px] text-[#a86a10]">
        <KeyRound size={18} className="mt-0.5 shrink-0" />
        <span>
          These codes are shown here only because the server is in development SMS mode. Only the newest code for each number works, and only
          until it expires. Numbers that are not registered as active employees never get a code, so they don&apos;t appear here.
        </span>
      </div>
      <Card>
        <Table>
          <thead>
            <tr>
              <Th>Employee</Th>
              <Th>Mobile number</Th>
              <Th>OTP</Th>
              <Th>Sent</Th>
              <Th>Expires</Th>
              <Th>Status</Th>
            </tr>
          </thead>
          <tbody>
            {data.length === 0 ? (
              <tr>
                <Td colSpan={6} className="py-12 text-center text-muted">
                  No OTPs sent yet. When someone taps “Send OTP” in the app, the code appears here.
                </Td>
              </tr>
            ) : (
              data.map((o) => <OtpRow key={`${o.phone}-${o.sent_at}`} otp={o} />)
            )}
          </tbody>
        </Table>
      </Card>
    </>
  );
}

function OtpRow({ otp: o }: { otp: DevOtp }) {
  const [copied, setCopied] = useState(false);
  const usable = o.latest && !o.expired;
  const copy = async () => {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(o.otp);
    } else {
      // Browsers hide the clipboard API on plain http addresses (a phone on the Wi-Fi).
      const box = document.createElement("textarea");
      box.value = o.otp;
      box.style.position = "fixed";
      box.style.opacity = "0";
      document.body.appendChild(box);
      box.select();
      const ok = document.execCommand("copy");
      box.remove();
      if (!ok) return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <Tr className={usable ? undefined : "opacity-55"}>
      <Td>
        <PersonCell name={o.user?.full_name ?? "Unknown"} sub={o.user?.employee_code} />
      </Td>
      <Td className="tabular-nums">{o.phone}</Td>
      <Td>
        <span className="inline-flex items-center gap-2">
          <span className="font-mono text-[17px] font-semibold tracking-[0.2em] text-ink">{o.otp}</span>
          <button type="button" onClick={() => void copy()} aria-label={`Copy OTP for ${o.phone}`} className="text-muted hover:text-ink">
            {copied ? <Check size={15} className="text-success" /> : <Copy size={15} />}
          </button>
        </span>
      </Td>
      <Td className="tabular-nums text-muted">{fmtTime(o.sent_at)}</Td>
      <Td className="tabular-nums text-muted">{fmtTime(o.expires_at)}</Td>
      <Td>
        {usable ? (
          <Badge tone="green" dot>Valid</Badge>
        ) : o.expired ? (
          <Badge tone="grey" dot>Expired</Badge>
        ) : (
          <Badge tone="grey" dot>Replaced</Badge>
        )}
      </Td>
    </Tr>
  );
}
