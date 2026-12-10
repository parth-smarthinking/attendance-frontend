"use client";

import { useRef, useState, type DragEvent } from "react";
import { CircleAlert, CloudUpload, Download, FileSpreadsheet, History, Loader2, RefreshCw, X } from "lucide-react";

import { PageHeader } from "@/components/shared/layout/PageHeader";
import { Button, Card, CardHeader, IconButton } from "@/components/shared/ui";
import { LoadState } from "@/components/admin-portal/PageNotice";
import { RunBanner, RunCounts, RunRowsTable, RunsTable, SuperAdminOnly } from "@/components/admin-portal/hrms-sync/HrmsSyncParts";
import { downloadHrmsTemplate, HRMS_MAX_BYTES, listHrmsSyncRuns, uploadHrmsSyncFile } from "@/lib/admin-portal/hrms-sync";
import { useCurrentAdmin } from "@/lib/admin-portal/session";
import { errorMessage } from "@/lib/api";
import { fmtDateTime } from "@/lib/format";
import { useAsync } from "@/lib/use-async";
import { cn } from "@/lib/cn";
import type { HrmsSyncRun } from "@/lib/types";

/** W21 — HRMS sync (Super Admin only, BRD 10.4). */
export default function HrmsSyncPage() {
  const admin = useCurrentAdmin();
  const allowed = admin.role === "SUPER_ADMIN";

  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [result, setResult] = useState<HrmsSyncRun | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const { data: runs, error, loading, reload } = useAsync(() => (allowed ? listHrmsSyncRuns() : Promise.resolve([])), [allowed]);

  const onFile = async (file: File | undefined) => {
    if (fileRef.current) fileRef.current.value = "";
    if (!file || uploading) return;
    setUploadError(null);
    if (!file.name.toLowerCase().endsWith(".csv")) return setUploadError("Please choose a .csv file.");
    if (file.size > HRMS_MAX_BYTES) return setUploadError("The file is larger than 5 MB. Split it into smaller files.");
    setUploading(file.name);
    try {
      setResult(await uploadHrmsSyncFile(file, { name: admin.name }));
      reload();
    } catch (e) {
      setUploadError(errorMessage(e, "The file couldn't be synced. Try again."));
    } finally {
      setUploading(null);
    }
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    void onFile(e.dataTransfer.files[0]);
  };

  const downloadTemplate = async () => {
    try {
      await downloadHrmsTemplate();
    } catch (e) {
      setUploadError(errorMessage(e, "The template couldn't be downloaded. Try again."));
    }
  };

  const header = (
    <PageHeader
      title="HRMS sync"
      subtitle="Keep users in step with the HR system: new joiners are created, changes updated, leavers deactivated"
      breadcrumbs={[{ label: "Integrations" }, { label: "HRMS sync" }]}
      actions={
        allowed && (
          <Button variant="secondary" onClick={() => void downloadTemplate()}>
            <Download size={16} /> Download template
          </Button>
        )
      }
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

  return (
    <>
      {header}

      <div>
        <Card>
          <CardHeader icon={<CloudUpload size={18} />} title="Upload HR file" subtitle="CSV, one employee per row, using the template columns" />
          <div className="p-5">
            <button
              type="button"
              disabled={!!uploading}
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                if (!uploading) setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
              className={cn(
                "flex w-full flex-col items-center justify-center rounded-[var(--radius-card)] border-2 border-dashed px-6 py-12 text-center transition-colors disabled:cursor-wait",
                dragOver ? "border-primary bg-primary-soft" : "border-line-strong bg-porcelain hover:border-primary",
              )}
            >
              <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-primary">
                {uploading ? <Loader2 size={22} className="animate-spin" /> : <CloudUpload size={22} />}
              </span>
              {uploading ? (
                <>
                  <span className="text-[15px] font-medium text-ink">Syncing {uploading}…</span>
                  <span className="mt-1 text-[13px] text-muted">This can take a moment for large files. Keep this page open.</span>
                </>
              ) : (
                <>
                  <span className="text-[15px] font-medium text-ink">
                    Drag &amp; drop the HR file here, or <span className="text-primary">choose a file</span>
                  </span>
                  <span className="mt-1 text-[13px] text-muted">Only .csv, up to 5 MB and 2,000 rows. The sync runs as soon as the file is uploaded.</span>
                </>
              )}
            </button>
            <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={(e) => void onFile(e.target.files?.[0])} />
            {uploadError && (
              <div role="alert" className="mt-4 flex items-start gap-2 rounded-[var(--radius-control)] border border-danger/30 bg-danger-soft px-3 py-2.5 text-[13px] text-[#b3343e]">
                <CircleAlert size={16} className="mt-0.5 shrink-0" />
                <span className="flex-1">{uploadError}</span>
                <button type="button" aria-label="Dismiss" onClick={() => setUploadError(null)}>
                  <X size={15} />
                </button>
              </div>
            )}
          </div>
        </Card>
      </div>

      {result && (
        <section className="mt-8">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-[18px] font-semibold text-ink">Sync result</h2>
              <p className="mt-0.5 text-[13px] text-muted">
                <FileSpreadsheet size={14} className="mr-1 inline text-subtle" />
                {result.fileName} · {fmtDateTime(result.startedAt)}
              </p>
            </div>
            <IconButton aria-label="Close result" onClick={() => setResult(null)}>
              <X size={16} />
            </IconButton>
          </div>
          <RunBanner run={result} />
          <div className="mt-5">
            <RunCounts counts={result.counts} />
          </div>
          <div className="mt-5">
            <RunRowsTable key={result.id} run={result} />
          </div>
        </section>
      )}

      <section className="mt-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-[18px] font-semibold text-ink">
              <History size={18} className="text-subtle" /> Sync history
            </h2>
            <p className="mt-0.5 text-[13px] text-muted">Uploads, HR system pushes and nightly pickups, newest first</p>
          </div>
          <Button variant="secondary" onClick={reload} disabled={loading}>
            <RefreshCw size={15} className={cn(loading && "animate-spin")} /> Refresh
          </Button>
        </div>
        {runs ? <RunsTable runs={runs} /> : <LoadState loading={loading} error={error} onRetry={reload} label="sync history" />}
      </section>
    </>
  );
}
