"use client";

import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { PageHeader } from "@/components/shared/layout/PageHeader";
import { Card, KeyValue, LinkButton } from "@/components/shared/ui";
import { HRMS_SOURCE_LABEL, HrmsRunStatusBadge } from "@/components/shared/ui/status";
import { LoadState } from "@/components/admin-portal/PageNotice";
import { RunBanner, RunCounts, RunRowsTable, SuperAdminOnly } from "@/components/admin-portal/hrms-sync/HrmsSyncParts";
import { getHrmsSyncRun } from "@/lib/admin-portal/hrms-sync";
import { useCurrentAdmin } from "@/lib/admin-portal/session";
import { fmtDateTime } from "@/lib/format";
import { useAsync } from "@/lib/use-async";

/** W21 — one HRMS sync run with its per-row results. */
export default function HrmsSyncRunPage() {
  const { id } = useParams<{ id: string }>();
  const admin = useCurrentAdmin();
  const allowed = admin.role === "SUPER_ADMIN";
  const { data: run, error, loading, reload } = useAsync(() => (allowed ? getHrmsSyncRun(id) : Promise.resolve(null)), [id, allowed]);

  const back = (
    <LinkButton href="/hrms-sync" variant="secondary">
      <ArrowLeft size={16} /> Back to HRMS sync
    </LinkButton>
  );
  const header = (
    <PageHeader
      title={run ? run.fileName : "Sync run"}
      subtitle="What the sync did with each row of the file"
      breadcrumbs={[{ label: "Integrations" }, { label: "HRMS sync", href: "/hrms-sync" }, { label: "Run" }]}
      actions={back}
    />
  );

  if (!allowed) {
    return (
      <>
        {header}
        <SuperAdminOnly name={admin.name} role={admin.role} />
      </>
    );
  }

  if (!run) {
    return (
      <>
        {header}
        <LoadState loading={loading} error={error} onRetry={reload} label="sync run" />
      </>
    );
  }

  return (
    <>
      {header}

      <Card className="mb-5 grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-5">
        <KeyValue label="Status" value={<HrmsRunStatusBadge status={run.status} />} />
        <KeyValue label="Source" value={HRMS_SOURCE_LABEL[run.source]} />
        <KeyValue label="Uploaded by" value={run.startedBy ?? "–"} />
        <KeyValue label="Started" value={fmtDateTime(run.startedAt)} />
        <KeyValue label="Finished" value={fmtDateTime(run.finishedAt)} />
      </Card>

      <RunBanner run={run} />

      {run.status === "COMPLETED" && (
        <>
          <div className="mt-5">
            <RunCounts counts={run.counts} />
          </div>
          <div className="mt-5">
            <RunRowsTable key={run.id} run={run} />
          </div>
        </>
      )}
    </>
  );
}
