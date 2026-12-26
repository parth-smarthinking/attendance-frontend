"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, CircleCheck, Loader2 } from "lucide-react";

import { PageHeader } from "@/components/shared/layout/PageHeader";
import { Button, Card } from "@/components/shared/ui";
import { EmployeeGate } from "@/components/user-portal/EmployeeShell";
import { GuidedFaceCapture } from "@/components/user-portal/GuidedFaceCapture";
import { startMyFace, submitMyFace } from "@/lib/user-portal/face";
import { useAsync } from "@/lib/user-portal/use-async";

/** FACE-01: a signed-in employee sends face photos (none yet, reset, or rejected) for an admin to approve. */
export default function MyFacePage() {
  return (
    <EmployeeGate>
      <MyFaceScreen />
    </EmployeeGate>
  );
}

function MyFaceScreen() {
  const router = useRouter();
  const { data: challenge, error, loading, reload } = useAsync(startMyFace, []);
  const [sent, setSent] = useState(false);

  return (
    <div>
      <PageHeader
        title="Verify your face"
        subtitle="Take 3 photos. Your admin approves them before you can check in."
        breadcrumbs={[{ label: "Dashboard", href: "/me" }, { label: "Verify your face" }]}
        homeHref="/me"
        actions={
          <Button variant="secondary" onClick={() => router.push("/me")}>
            <ArrowLeft size={16} /> Back
          </Button>
        }
      />
      <Card className="mx-auto max-w-[520px] p-5">
        {sent ? (
          <div className="py-8 text-center">
            <CircleCheck size={44} className="mx-auto text-success" />
            <p className="mt-3 text-[18px] font-semibold">Photos sent</p>
            <p className="mt-1 text-[13.5px] text-muted">You can check in after your admin approves them.</p>
            <Button className="mt-6" onClick={() => router.replace("/me")}>
              Back to home
            </Button>
          </div>
        ) : error ? (
          <div className="py-8 text-center">
            <p className="text-[14px] text-danger">{error.message}</p>
            <Button variant="secondary" className="mt-4" onClick={reload}>
              Try again
            </Button>
          </div>
        ) : !challenge || loading ? (
          <Loader2 size={28} className="mx-auto my-16 animate-spin text-subtle" />
        ) : (
          <GuidedFaceCapture
            key={challenge.challenge_id}
            steps={challenge.steps}
            onSubmit={async (photos) => {
              await submitMyFace(challenge.challenge_id, photos);
              setSent(true);
            }}
            onExpired={reload}
          />
        )}
      </Card>
    </div>
  );
}
