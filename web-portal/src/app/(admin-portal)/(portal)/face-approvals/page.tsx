"use client";

import { useEffect, useState } from "react";
import { ScanFace } from "lucide-react";

import { errorNotice, LoadState, PageNotice, type Notice } from "@/components/admin-portal/PageNotice";
import { PageHeader } from "@/components/shared/layout/PageHeader";
import { Badge, Button, Card, EmptyState, Field, FilterBar, Modal, Pagination, PersonCell, SearchInput, Table, Tabs, Td, Textarea, Th, Tr } from "@/components/shared/ui";
import { approveFace, listFaceVerifications, rejectFace, type FaceQueue, type FaceVerificationRow } from "@/lib/admin-portal/face-verifications";
import { fmtDateTime } from "@/lib/format";
import { useAsync } from "@/lib/use-async";

const PAGE_SIZE = 12;

const HINT: Record<FaceQueue, string> = {
  PENDING: "Compare the photos with the person. They can check in only after you approve.",
  UNREVIEWED: "These faces came from a first check-in selfie and work already. Confirm that each one is the right person.",
  ACTIVE: "Approved faces, including the ones an admin enrolled.",
  REJECTED: "These people were asked to send new photos. Rejected photos are deleted.",
};

function statusBadge(r: FaceVerificationRow) {
  if (r.status === "PENDING") return <Badge tone={r.isOverdue ? "red" : "amber"} dot>{r.isOverdue ? "Overdue" : "Waiting"}</Badge>;
  if (r.status === "REJECTED") return <Badge tone="red" dot>Rejected</Badge>;
  return r.reviewedAt ? <Badge tone="green" dot>Approved</Badge> : <Badge tone="blue" dot>Not reviewed</Badge>;
}

const canDecide = (r: FaceVerificationRow) => r.status === "PENDING" || (r.status === "ACTIVE" && !r.reviewedAt);

/** FACE-01: face photos employees sent. An admin (for their own people) or a Super Admin approves or rejects them. */
export default function FaceApprovalsPage() {
  const [queue, setQueue] = useState<FaceQueue>("PENDING");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<FaceVerificationRow | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const { data, error, loading, reload } = useAsync(
    () => listFaceVerifications(queue, { page, limit: PAGE_SIZE, search }),
    [queue, page, search],
  );

  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(query.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [query]);

  return (
    <>
      <PageHeader title="Face Approvals" subtitle={HINT[queue]} breadcrumbs={[{ label: "Workflows" }, { label: "Face Approvals" }]} />
      <PageNotice notice={notice} onDismiss={() => setNotice(null)} />

      {!data || error ? (
        <LoadState loading={loading} error={error} onRetry={reload} label="face approvals" />
      ) : (
        <Card>
          <Tabs
            className="px-4 pt-2"
            value={queue}
            onChange={(q) => {
              setQueue(q);
              setPage(1);
            }}
            tabs={[
              { value: "PENDING", label: "Waiting" },
              { value: "UNREVIEWED", label: "Not reviewed" },
              { value: "ACTIVE", label: "Approved" },
              { value: "REJECTED", label: "Rejected" },
            ]}
          />
          <FilterBar>
            <SearchInput value={query} onChange={setQuery} placeholder="Search name or employee code" className="w-full sm:w-72" />
          </FilterBar>
          <div className={loading ? "opacity-60" : undefined}>
            <Table>
              <thead>
                <tr>
                  <Th>Employee</Th>
                  <Th>Department</Th>
                  <Th>Status</Th>
                  <Th>Sent</Th>
                  <Th>Decided by</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {data.rows.length === 0 ? (
                  <tr>
                    <Td colSpan={6}>
                      <EmptyState icon={<ScanFace size={28} />} title="No faces here" text={queue === "PENDING" ? "Nothing is waiting for you." : "Try another tab or search."} />
                    </Td>
                  </tr>
                ) : (
                  data.rows.map((r) => (
                    <Tr key={r.id}>
                      <Td>
                        <PersonCell name={r.user.fullName} sub={r.user.employeeCode} href={`/users/${r.user.id}`} />
                      </Td>
                      <Td className="text-[13px]">{r.user.department ?? "–"}</Td>
                      <Td>{statusBadge(r)}</Td>
                      <Td className="whitespace-nowrap text-[13px] text-muted">{fmtDateTime(r.submittedAt)}</Td>
                      <Td className="text-[13px] text-muted">{r.reviewedBy ?? "–"}</Td>
                      <Td className="text-right">
                        <Button size="sm" variant={canDecide(r) ? "primary" : "secondary"} onClick={() => setOpen(r)}>
                          {canDecide(r) ? "Review" : "View"}
                        </Button>
                      </Td>
                    </Tr>
                  ))
                )}
              </tbody>
            </Table>
          </div>
          <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onPage={setPage} />
        </Card>
      )}

      {open && (
        <ReviewModal
          key={open.id}
          row={open}
          onClose={() => setOpen(null)}
          onDone={(text) => {
            setNotice({ tone: "success", text });
            setOpen(null);
            reload();
          }}
          onError={(e) => {
            setNotice(errorNotice(e, "Couldn't save the decision."));
            setOpen(null);
            reload();
          }}
        />
      )}
    </>
  );
}

function ReviewModal({ row, onClose, onDone, onError }: { row: FaceVerificationRow; onClose: () => void; onDone: (text: string) => void; onError: (e: unknown) => void }) {
  const [rejecting, setRejecting] = useState(false);
  const [remark, setRemark] = useState("");
  const [problem, setProblem] = useState("");
  const [saving, setSaving] = useState(false);
  const name = row.user.fullName;

  async function decide(approve: boolean) {
    if (!approve && !remark.trim()) return setProblem("Tell the employee what to fix");
    setSaving(true);
    try {
      if (approve) await approveFace(row.id);
      else await rejectFace(row.id, remark);
      onDone(approve ? `${name}'s face is approved. They can check in now.` : `${name} was asked to send new photos.`);
    } catch (e) {
      onError(e);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={canDecide(row) ? "Review face photos" : "Face photos"}
      subtitle={`${name} · ${row.user.employeeCode} · ${fmtDateTime(row.submittedAt)}`}
      width={680}
      footer={
        !canDecide(row) ? (
          <Button variant="secondary" onClick={onClose}>Close</Button>
        ) : rejecting ? (
          <>
            <Button variant="secondary" onClick={() => setRejecting(false)} disabled={saving}>Back</Button>
            <Button variant="danger" onClick={() => void decide(false)} disabled={saving}>{saving ? "Saving…" : "Reject photos"}</Button>
          </>
        ) : (
          <>
            <Button variant="danger" onClick={() => setRejecting(true)} disabled={saving}>Reject</Button>
            <Button variant="success" onClick={() => void decide(true)} disabled={saving}>{saving ? "Saving…" : "Approve"}</Button>
          </>
        )
      }
    >
      <div className="grid gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {statusBadge(row)}
          {row.status === "PENDING" && row.reviewDueAt && <span className="text-[13px] text-muted">Decide by {fmtDateTime(row.reviewDueAt)}</span>}
        </div>
        {row.photoUrls.length > 0 ? (
          <div className={row.photoUrls.length > 1 ? "grid grid-cols-3 gap-3" : "mx-auto w-full max-w-[260px]"}>
            {row.photoUrls.map((url, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={url} src={url} alt={`Photo ${i + 1} of ${name}`} className="aspect-[3/4] w-full rounded-[var(--radius-control)] bg-porcelain object-cover" />
            ))}
          </div>
        ) : (
          <p className="rounded-[var(--radius-control)] bg-porcelain px-4 py-3 text-[13px] text-muted">
            {canDecide(row) ? "There are no photos to show for this face." : row.status === "REJECTED" ? "Rejected photos are deleted, for privacy." : "No photos are kept for this face."}
          </p>
        )}
        {row.status === "PENDING" && row.livenessScore !== null && row.livenessScore < 0.5 && (
          <p className="rounded-[var(--radius-control)] bg-warning-soft px-4 py-3 text-[13px] text-ink">
            Look closely: these may be photos of a photo or a screen. The automatic check is often wrong, so decide by what you see.
          </p>
        )}
        {row.remark && <p className="text-[13px]"><span className="text-muted">Note:</span> {row.remark}</p>}
        {rejecting && (
          <Field label="Reason" required error={problem || undefined} hint="The employee sees this in the app">
            <Textarea
              value={remark}
              onChange={(e) => {
                setRemark(e.target.value);
                setProblem("");
              }}
              maxLength={255}
              placeholder="e.g. The photo is too dark. Take it in good light."
            />
          </Field>
        )}
      </div>
    </Modal>
  );
}
