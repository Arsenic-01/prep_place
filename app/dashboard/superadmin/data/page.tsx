import { connection } from "next/server";
import { getSuperAdminMasterData } from "@/actions/superadmin.actions";
import { MasterDataCrudClient } from "@/components/superadmin/master-data-crud-client";
import { PageHeader } from "@/components/layout/page-header";

export const instant = false;

export default async function SuperAdminDataPage() {
  await connection();
  const data = await getSuperAdminMasterData();

  return (
    <div className="max-w-6xl mx-auto w-full flex flex-col gap-6 pb-12">
      <PageHeader
        eyebrow="Superuser CRUD"
        title="Master Data & Content Moderation"
        description="Manage branches, skills, scheduled drives, and interview question bank entries."
      />
      <MasterDataCrudClient
        branches={data.branches}
        skills={data.skills}
        drives={data.drives}
        experiences={data.experiences}
      />
    </div>
  );
}
