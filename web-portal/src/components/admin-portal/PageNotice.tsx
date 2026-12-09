"use client";

import { CircleAlert, CircleCheck, Loader2, RefreshCw, X } from "lucide-react";

import { Button, Card, IconButton } from "@/components/shared/ui";
import { errorMessage } from "@/lib/api";
import { cn } from "@/lib/cn";

export type Notice = { tone: "success" | "error"; text: string } | null;

/** Result of a save / delete: green on success, red with the server's message on failure. */
export function PageNotice({ notice, onDismiss, className }: { notice: Notice; onDismiss: () => void; className?: string }) {
  if (!notice) return null;
  const ok = notice.tone === "success";
  return (
    <div
      role={ok ? "status" : "alert"}
      className={cn(
        "mb-4 flex items-center gap-2 rounded-[var(--radius-control)] border px-4 py-2.5 text-[13.5px]",
        ok ? "border-success/30 bg-success-soft text-[#0f7a58]" : "border-danger/30 bg-danger-soft text-danger",
        className,
      )}
    >
      {ok ? <CircleCheck size={16} /> : <CircleAlert size={16} />}
      <span className="flex-1">{notice.text}</span>
      <IconButton aria-label="Dismiss" onClick={onDismiss} className={cn("h-7 w-7", ok ? "text-[#0f7a58]" : "text-danger")}>
        <X size={14} />
      </IconButton>
    </div>
  );
}

/** Turn any thrown error into an error notice. */
export const errorNotice = (e: unknown, fallback = "Something went wrong. Try again."): Notice => ({ tone: "error", text: errorMessage(e, fallback) });

/** Shown instead of a list while it loads for the first time, or when loading failed. */
export function LoadState({ loading, error, onRetry, label = "data" }: { loading: boolean; error: Error | null; onRetry: () => void; label?: string }) {
  if (error) {
    return (
      <Card className="flex flex-col items-center gap-3 px-6 py-12 text-center">
        <CircleAlert size={26} className="text-danger" />
        <p className="text-[14px] font-medium text-ink">Couldn&apos;t load {label}</p>
        <p className="max-w-md text-[13px] text-muted">{errorMessage(error)}</p>
        <Button variant="secondary" onClick={onRetry}>
          <RefreshCw size={15} /> Try again
        </Button>
      </Card>
    );
  }
  if (loading) {
    return (
      <Card className="flex items-center justify-center gap-2 px-6 py-16 text-[13.5px] text-muted">
        <Loader2 size={18} className="animate-spin text-primary" /> Loading {label}…
      </Card>
    );
  }
  return null;
}
