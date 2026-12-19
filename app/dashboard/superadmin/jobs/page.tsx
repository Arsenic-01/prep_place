import { connection } from "next/server";
import { getSuperAdminJobsCompaniesData } from "@/actions/superadmin.actions";
import { JobsCompaniesCrudClient } from "@/components/superadmin/jobs-companies-crud-client";
import { PageHeader } from "@/components/layout/page-header";

export const instant = false;

export default async function SuperAdminJobsPage() {
  await connection();
  const data = await getSuperAdminJobsCompaniesData();

  return (
    <div className="max-w-6xl mx-auto w-full flex flex-col gap-6 pb-12">
      <PageHeader
        eyebrow="Superuser CRUD"
        title="Jobs & Companies"
        description="Create, edit, publish, archive, or delete any company or job listing across the platform."
      />
      <JobsCompaniesCrudClient jobs={data.jobs} companies={data.companies} />
    </div>
  );
}
