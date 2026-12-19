import { connection } from "next/server";
import {
  getStudentByUserId,
  getUserProfileRecord,
  getUserRoles,
  pickPrimaryRole,
  requireAuthUser,
} from "@/lib/auth";
import { PageHeader } from "@/components/layout/page-header";
import { AccountSettingsClient } from "@/components/settings/account-settings-client";

export const instant = false;

export default async function AccountSettingsPage() {
  await connection();
  const user = await requireAuthUser();

  const [roles, profile, studentData] = await Promise.all([
    getUserRoles(user.id),
    getUserProfileRecord(user.id),
    getStudentByUserId(user.id),
  ]);

  const primaryRole =
    pickPrimaryRole(roles.map((r) => r.roleName))?.replaceAll("_", " ") ??
    "user";

  return (
    <div className="max-w-3xl mx-auto w-full flex flex-col gap-6 px-4 sm:px-6 lg:px-8 py-6 pb-14">
      <PageHeader
        eyebrow="Account"
        title="Settings & Security"
        description="Manage your password, review account details, or permanently delete your account."
      />

      <AccountSettingsClient
        email={user.email ?? ""}
        displayName={studentData?.name || profile?.displayName || "User"}
        roleLabel={primaryRole}
        joinedAt={(profile?.createdAt ?? new Date()).toISOString()}
      />
    </div>
  );
}
