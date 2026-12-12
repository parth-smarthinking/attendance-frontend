"use client";

import { useMemo, useState } from "react";
import { CircleCheck, Eye, LifeBuoy, Wrench } from "lucide-react";

import { errorNotice, LoadState, PageNotice, type Notice } from "@/components/admin-portal/PageNotice";
import { PageHeader } from "@/components/shared/layout/PageHeader";
import { Badge, Button, Card, EmptyState, Field, FilterBar, IconButton, Modal, PersonCell, SearchInput, Table, Tabs, Td, Textarea, Th, Tr } from "@/components/shared/ui";
import { ISSUE_CATEGORY_LABEL, listIssues, updateIssueStatus, type IssueRow, type IssueStatus } from "@/lib/admin-portal/issues";
import { useCurrentAdmin } from "@/lib/admin-portal/session";
import { fmtDateTime } from "@/lib/format";
import { useAsync } from "@/lib/use-async";

type Tab = IssueStatus | "ALL";
type Mode = "view" | IssueStatus;

const STATUS: Record<IssueStatus, { label: string; tone: "amber" | "blue" | "green" }> = {
  OPEN: { label: "Open", tone: "amber" },
  IN_PROGRESS: { label: "In progress", tone: "blue" },
  RESOLVED: { label: "Resolved", tone: "green" },
};

function IssueStatusBadge({ status }: { status: IssueStatus }) {
  return <Badge tone={STATUS[status].tone} dot>{STATUS[status].label}</Badge>;
}

/**
 * Reported issues: problems employees report from the app (app, attendance, location, phone). Their admin (or a
 * Super Admin) marks them in progress or resolved with a note; the employee is notified.
 */
export default function IssuesPage() {
  const isSuperAdmin = useCurrentAdmin().role === "SUPER_ADMIN";
  const { data, error, loading, reload } = useAsync(listIssues, []);
  const list = useMemo(() => data ?? [], [data]);
  const [tab, setTab] = useState<Tab>("OPEN");
  const [query, setQuery] = useState("");
  const [target, setTarget] = useState<{ mode: Mode; issue: IssueRow } | null>(null);
  const [notice, setNotice] = useState<Notice>(null);

  const searched = list.filter((i) => {
    const q = query.trim().toLowerCase();
    return !q || `${i.user.fullName} ${i.user.employeeCode} ${ISSUE_CATEGORY_LABEL[i.category]} ${i.description} ${i.device}`.toLowerCase().includes(q);
  });
  const count = (s: Tab) => searched.filter((i) => s === "ALL" || i.status === s).length;
  const rows = searched.filter((i) => tab === "ALL" || i.status === tab);

  return (
    <>
      <PageHeader
        title="Reported Issues"
        subtitle={isSuperAdmin ? "Problems employees reported from the app" : "Problems the employees who work under you reported from the app"}
        breadcrumbs={[{ label: "Workflows" }, { label: "Reported Issues" }]}
      />

      <PageNotice notice={notice} onDismiss={() => setNotice(null)} />

      {!data ? (
        <LoadState loading={loading} error={error} onRetry={reload} label="reported issues" />
      ) : (
        <Card>
          <Tabs
            className="px-4 pt-2"
            value={tab}
            onChange={setTab}
            tabs={[
              { value: "OPEN", label: "Open", count: count("OPEN") },
              { value: "IN_PROGRESS", label: "In progress", count: count("IN_PROGRESS") },
              { value: "RESOLVED", label: "Resolved", count: count("RESOLVED") },
              { value: "ALL", label: "All", count: count("ALL") },
            ]}
          />
          <FilterBar>
            <SearchInput value={query} onChange={setQuery} placeholder="Search employee, type, text or phone" className="w-full sm:w-72" />
          </FilterBar>
          <Table>
            <thead>
              <tr>
                <Th>Employee</Th>
                <Th>Type</Th>
                <Th>Issue</Th>
                <Th>Phone / app</Th>
                <Th>Status</Th>
                <Th>Reported</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <Td colSpan={7}>
                    <EmptyState icon={<LifeBuoy size={28} />} title="No reported issues" text={tab === "OPEN" ? "Nothing is waiting for you." : "Try another tab or search."} />
                  </Td>
                </tr>
              ) : (
                rows.map((i) => (
                  <Tr key={i.id}>
                    <Td>
                      <PersonCell name={i.user.fullName} sub={i.user.employeeCode} href={`/users/${i.user.id}`} />
                    </Td>
                    <Td className="whitespace-nowrap text-[13px]">{ISSUE_CATEGORY_LABEL[i.category]}</Td>
                    <Td className="max-w-[320px]">
                      <button type="button" onClick={() => setTarget({ mode: "view", issue: i })} className="line-clamp-2 text-left text-[13px] text-ink hover:text-primary">
                        {i.description}
                      </button>
                    </Td>
                    <Td className="max-w-[200px] text-[12.5px] text-muted">
                      <span className="line-clamp-2">{i.device || "–"}{i.appVersion ? ` · app ${i.appVersion}` : ""}</span>
                    </Td>
                    <Td>
                      <IssueStatusBadge status={i.status} />
                    </Td>
                    <Td className="whitespace-nowrap text-[13px] text-muted">{fmtDateTime(i.createdAt)}</Td>
                    <Td className="text-right">
                      <span className="inline-flex items-center gap-0.5">
                        <IconButton aria-label="View" title="View" onClick={() => setTarget({ mode: "view", issue: i })} className="h-8 w-8">
                          <Eye size={16} />
                        </IconButton>
                        {i.status === "OPEN" && (
                          <IconButton aria-label="Mark in progress" title="Mark in progress" onClick={() => setTarget({ mode: "IN_PROGRESS", issue: i })} className="h-8 w-8 hover:text-primary">
                            <Wrench size={16} />
                          </IconButton>
                        )}
                        {i.status !== "RESOLVED" && (
                          <IconButton aria-label="Resolve" title="Resolve" onClick={() => setTarget({ mode: "RESOLVED", issue: i })} className="h-8 w-8 hover:text-success">
                            <CircleCheck size={16} />
                          </IconButton>
                        )}
                      </span>
                    </Td>
                  </Tr>
                ))
              )}
            </tbody>
          </Table>
          <div className="px-4 py-3 text-[13px] text-muted">
            {rows.length} of {list.length} {list.length === 1 ? "report" : "reports"}
          </div>
        </Card>
      )}

      {target && (
        <IssueModal
          key={`${target.issue.id}-${target.mode}`}
          issue={target.issue}
          mode={target.mode}
          onMode={(mode) => setTarget({ ...target, mode })}
          onClose={() => setTarget(null)}
          onDone={(saved) => {
            setNotice({ tone: "success", text: `${saved.user.fullName}'s issue is now ${STATUS[saved.status].label.toLowerCase()}. They were notified.` });
            setTarget(null);
            reload();
          }}
          onError={(e) => setNotice(errorNotice(e, "Couldn't update the issue."))}
        />
      )}
    </>
  );
}

function IssueModal({
  issue,
  mode,
  onMode,
  onClose,
  onDone,
  onError,
}: {
  issue: IssueRow;
  mode: Mode;
  onMode: (m: Mode) => void;
  onClose: () => void;
  onDone: (i: IssueRow) => void;
  onError: (e: unknown) => void;
}) {
  const [remark, setRemark] = useState("");
  const [problem, setProblem] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (mode === "view") return;
    if (mode === "RESOLVED" && !remark.trim()) {
      setProblem("Tell the employee what was done");
      return;
    }
    setSaving(true);
    try {
      onDone(await updateIssueStatus(issue.id, mode, remark));
    } catch (e) {
      onError(e);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const title = mode === "RESOLVED" ? "Resolve issue" : mode === "IN_PROGRESS" ? "Mark in progress" : mode === "OPEN" ? "Reopen issue" : "Reported issue";

  return (
    <Modal
      open
      onClose={onClose}
      title={title}
      subtitle={`${issue.user.fullName} · ${issue.user.employeeCode} · ${fmtDateTime(issue.createdAt)}`}
      width={560}
      footer={
        mode === "view" ? (
          <>
            {issue.status === "RESOLVED" && <Button variant="secondary" onClick={() => onMode("OPEN")}>Reopen</Button>}
            {issue.status === "OPEN" && <Button variant="secondary" onClick={() => onMode("IN_PROGRESS")}>Mark in progress</Button>}
            {issue.status !== "RESOLVED" ? (
              <Button variant="success" onClick={() => onMode("RESOLVED")}>Resolve</Button>
            ) : (
              <Button variant="secondary" onClick={onClose}>Close</Button>
            )}
          </>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <Button variant={mode === "RESOLVED" ? "success" : "primary"} onClick={save} disabled={saving}>
              {saving ? "Saving…" : title}
            </Button>
          </>
        )
      }
    >
      <div className="grid gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="navy">{ISSUE_CATEGORY_LABEL[issue.category]}</Badge>
          <IssueStatusBadge status={issue.status} />
        </div>
        <div>
          <p className="mb-1 text-[12.5px] font-medium uppercase tracking-wide text-subtle">What happened</p>
          <p className="whitespace-pre-wrap break-words text-[14px] text-ink">{issue.description}</p>
        </div>
        <div className="grid gap-1 rounded-[var(--radius-control)] bg-porcelain px-3 py-2.5 text-[13px]">
          <span><span className="text-muted">Phone:</span> {issue.device || "–"}</span>
          <span><span className="text-muted">App version:</span> {issue.appVersion ?? "–"}</span>
          {issue.user.phone && <span><span className="text-muted">Mobile:</span> {issue.user.phone}</span>}
        </div>
        {issue.adminRemark && (
          <div className="rounded-[var(--radius-control)] border border-line px-3 py-2.5 text-[13px]">
            <p className="text-muted">Last note{issue.handledBy ? ` from ${issue.handledBy}` : ""}{issue.resolvedAt ? ` · resolved ${fmtDateTime(issue.resolvedAt)}` : ""}</p>
            <p className="mt-0.5 text-ink">“{issue.adminRemark}”</p>
          </div>
        )}
        {mode !== "view" && (
          <Field label="Note to the employee" required={mode === "RESOLVED"} error={problem || undefined} hint="The employee sees this in the app">
            <Textarea
              value={remark}
              onChange={(e) => { setRemark(e.target.value); setProblem(""); }}
              maxLength={1000}
              placeholder={mode === "RESOLVED" ? "e.g. Fixed on our side, please try checking out again" : "Optional"}
            />
          </Field>
        )}
      </div>
    </Modal>
  );
}
