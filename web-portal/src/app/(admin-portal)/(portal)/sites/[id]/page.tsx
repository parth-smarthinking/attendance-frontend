"use client";

import { MapPinOff } from "lucide-react";
import { useParams, useSearchParams } from "next/navigation";

import { PageHeader } from "@/components/shared/layout/PageHeader";
import { SiteForm } from "@/components/admin-portal/sites/SiteForm";
import { Card, EmptyState, LinkButton } from "@/components/shared/ui";
import { ActiveBadge } from "@/components/shared/ui/status";
import { LoadState } from "@/components/admin-portal/PageNotice";
import { getSite } from "@/lib/admin-portal/api";
import { isApiError } from "@/lib/api";
import { useAsync } from "@/lib/use-async";

/** W12 — edit site. */
export default function EditSitePage() {
  const { id } = useParams<{ id: string }>();
  const justCreated = useSearchParams().get("created") === "1";
  const { data: site, error, loading, reload } = useAsync(() => getSite(id), [id]);
  const notFound = isApiError(error) && (error.code === "NOT_FOUND" || error.code === "VALIDATION_ERROR");

  if (!site && !notFound) {
    return (
      <>
        <PageHeader title="Site" breadcrumbs={[{ label: "Sites", href: "/sites" }, { label: "…" }]} />
        <LoadState loading={loading} error={error} onRetry={reload} label="the site" />
      </>
    );
  }

  if (!site) {
    return (
      <>
        <PageHeader title="Site not found" breadcrumbs={[{ label: "Sites", href: "/sites" }, { label: "Not found" }]} />
        <Card>
          <EmptyState icon={<MapPinOff size={32} />} title="This site does not exist" text={`No site with id "${id}".`} />
          <div className="flex justify-center pb-10">
            <LinkButton href="/sites" variant="secondary">
              Back to sites
            </LinkButton>
          </div>
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title={
          <span className="flex items-center gap-3">
            {site.name} <ActiveBadge active={site.status === "ACTIVE"} />
          </span>
        }
        subtitle={site.address ? `${site.code} · ${site.address}` : site.code}
        breadcrumbs={[{ label: "Sites", href: "/sites" }, { label: site.name }]}
      />
      <SiteForm key={site.id} site={site} justCreated={justCreated} />
    </>
  );
}
