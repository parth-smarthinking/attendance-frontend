"use client";

import { PageHeader } from "@/components/shared/layout/PageHeader";
import { SiteForm } from "@/components/admin-portal/sites/SiteForm";

/** W12 — new site. */
export default function NewSitePage() {
  return (
    <>
      <PageHeader
        title="Add a site"
        subtitle="Draw the geofence employees must be inside to punch"
        breadcrumbs={[{ label: "Sites", href: "/sites" }, { label: "New site" }]}
      />
      <SiteForm />
    </>
  );
}
