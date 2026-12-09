"use client";

import { useRouter } from "next/navigation";

import { PageHeader } from "@/components/shared/layout/PageHeader";
import { UserForm } from "@/components/admin-portal/users/UserForm";

/** W8 — Add user. */
export default function NewUserPage() {
  const router = useRouter();
  return (
    <>
      <PageHeader
        title="Add user"
        subtitle="Create an employee, manager or admin account"
        breadcrumbs={[{ label: "Users", href: "/users" }, { label: "Add user" }]}
      />
      <UserForm onCancel={() => router.push("/users")} />
    </>
  );
}
