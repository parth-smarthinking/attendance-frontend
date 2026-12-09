"use client";

import { MapPinOff } from "lucide-react";
import { useParams } from "next/navigation";

import { PageHeader } from "@/components/shared/layout/PageHeader";
import { SiteForm } from "@/components/admin-portal/sites/SiteForm";
import { Card, EmptyState, LinkButton } from "@/components/shared/ui";
import { ActiveBadge } from "@/components/shared/ui/status";
import { siteById } from "@/lib/mock-data";

/** W12 — edit site. */
export default function EditSitePage() {
  const { id } = useParams<{ id: string }>();
  const site = siteById(id);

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
        subtitle={`${site.code} · ${site.address}`}
        breadcrumbs={[{ label: "Sites", href: "/sites" }, { label: site.name }]}
      />
      <SiteForm key={site.id} site={site} />
    </>
  );
}
