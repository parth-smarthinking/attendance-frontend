"use client";

import { Button, Modal } from "@/components/shared/ui";
import type { User } from "@/lib/types";

/** Confirm dialog for Deactivate / Activate (W7 row action, W8 header action). */
export function UserStatusModal<U extends User>({
  user,
  onClose,
  onConfirm,
  busy = false,
}: {
  user: U | null;
  onClose: () => void;
  onConfirm: (u: U) => void;
  busy?: boolean;
}) {
  const deactivate = user?.status === "ACTIVE";
  return (
    <Modal
      open={!!user}
      onClose={onClose}
      title={deactivate ? "Deactivate user?" : "Activate user?"}
      subtitle={user ? `${user.fullName} · ${user.employeeCode}` : undefined}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button variant={deactivate ? "danger" : "success"} onClick={() => user && onConfirm(user)} disabled={busy}>
            {deactivate ? "Deactivate" : "Activate"}
          </Button>
        </>
      }
    >
      <p className="text-[13.5px] leading-6 text-muted">
        {deactivate
          ? "The user is signed out of the app and portal and can no longer punch in. Attendance history is kept. You can activate the user again at any time."
          : "The user can sign in again with OTP and punch in from their approved device."}
      </p>
    </Modal>
  );
}
