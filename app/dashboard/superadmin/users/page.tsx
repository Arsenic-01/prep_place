import { connection } from "next/server";
import { getSuperAdminUsersData } from "@/actions/superadmin.actions";
import { UsersCrudClient } from "@/components/superadmin/users-crud-client";
import { PageHeader } from "@/components/layout/page-header";

export const instant = false;

export default async function SuperAdminUsersPage() {
  await connection();
  const data = await getSuperAdminUsersData();

  return (
    <div className="max-w-6xl mx-auto w-full flex flex-col gap-6 pb-12">
      <PageHeader
        eyebrow="Superuser CRUD"
        title="Users, Roles & Students"
        description="Assign or revoke roles, link recruiters to companies, and create, edit, or delete student records."
      />
      <UsersCrudClient
        users={data.users}
        students={data.students}
        branches={data.branches}
        companies={data.companies}
      />
    </div>
  );
}
