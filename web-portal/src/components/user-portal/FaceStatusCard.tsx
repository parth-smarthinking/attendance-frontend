import { Hourglass, ScanFace } from "lucide-react";

import { LinkButton } from "@/components/shared/ui";
import type { FaceVerificationStatusDto } from "@/lib/api";
import { cn } from "@/lib/cn";

/** Home: what is still missing before this person can check in: send face photos, or wait for the admin. */
export function FaceStatusCard({ face }: { face: FaceVerificationStatusDto }) {
  const waiting = face.status === "PENDING";
  const rejected = face.status === "REJECTED";
  const Icon = waiting ? Hourglass : ScanFace;
  return (
    <div className={cn("mb-5 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-[var(--radius-card)] px-4 py-3.5", rejected ? "bg-danger-soft" : "bg-warning-soft")}>
      <Icon size={20} className={cn("shrink-0", rejected ? "text-danger" : "text-[#a86a10]")} aria-hidden />
      <div className="min-w-0 flex-1 basis-52">
        <p className={cn("text-[14px] font-semibold", rejected ? "text-danger" : "text-[#a86a10]")}>
          {waiting ? "Face photos waiting for approval" : rejected ? "Your face photos were rejected" : "Verify your face"}
        </p>
        <p className="text-[13px] text-ink">
          {waiting
            ? "You can check in after your admin approves them."
            : rejected
              ? `${face.remark ? `Reason: ${face.remark}. ` : ""}Take new photos.`
              : "Take 3 photos of your face. You can check in after your admin approves them."}
        </p>
      </div>
      {!waiting && (
        <LinkButton href="/me/face" size="sm">
          Take photos
        </LinkButton>
      )}
    </div>
  );
}
