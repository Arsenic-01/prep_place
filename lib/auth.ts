import "server-only";
import { cache } from "react";
import { cacheLife, cacheTag } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";

import { createClient } from "@/utils/supabase/server";
import { db } from "@/db";
import {
  userRole,
  student,
  companyRecruiter,
  company,
  userProfile,
} from "@/utils/drizzle/schema";
import { CACHE_TAGS } from "@/lib/cache-tags";

const ROLE_PRIORITY: Record<string, number> = {
  super_admin: 0,
  placement_admin: 1,
  recruiter: 2,
  student: 3,
};

export function pickPrimaryRole(roleNames: string[]): string | null {
  if (!roleNames.length) return null;
  return [...roleNames].sort(
    (a, b) => (ROLE_PRIORITY[a] ?? 99) - (ROLE_PRIORITY[b] ?? 99),
  )[0];
}

// Per-request deduplicated Supabase Auth lookup (reads cookies — cannot use "use cache")
export const getAuthUser = cache(async () => {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user ?? null;
});

export async function requireAuthUser() {
  const user = await getAuthUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

// Cross-request cached DB lookups keyed by userId and invalidated via updateTag()
export async function getUserRoles(userId: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(CACHE_TAGS.userRole(userId), CACHE_TAGS.users);
  return db.select().from(userRole).where(eq(userRole.userId, userId));
}

export async function getUserProfileRecord(userId: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(CACHE_TAGS.userProfile(userId), CACHE_TAGS.users);
  const rows = await db
    .select()
    .from(userProfile)
    .where(eq(userProfile.id, userId))
    .limit(1);
  return rows[0] ?? null;
}

export async function getStudentByUserId(userId: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(CACHE_TAGS.studentByUser(userId), CACHE_TAGS.students);
  const rows = await db
    .select()
    .from(student)
    .where(eq(student.userId, userId))
    .limit(1);
  return rows[0] ?? null;
}

export async function getRecruiterMembershipByUserId(userId: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(
    CACHE_TAGS.recruiterByUser(userId),
    CACHE_TAGS.users,
    CACHE_TAGS.companies,
  );
  const memberships = await db
    .select({
      companyId: companyRecruiter.companyId,
      accessLevel: companyRecruiter.accessLevel,
      membershipStatus: companyRecruiter.membershipStatus,
      companyName: company.name,
      companyIndustry: company.industry,
    })
    .from(companyRecruiter)
    .innerJoin(company, eq(companyRecruiter.companyId, company.id))
    .where(eq(companyRecruiter.userId, userId));

  return (
    memberships.find((m) => m.membershipStatus === "active") ??
    memberships[0] ??
    null
  );
}

export async function requireRole(allowedRoles: string[]) {
  const user = await requireAuthUser();
  const roles = await getUserRoles(user.id);

  const roleNames = roles.map((r) => r.roleName);
  const hasRole = allowedRoles.some((r) => roleNames.includes(r));

  if (!hasRole) {
    redirect("/dashboard");
  }

  return { user, roles: roleNames };
}

export async function requireStudentContext() {
  const { user } = await requireRole(["student"]);
  const studentRecord = await getStudentByUserId(user.id);
  return { user, student: studentRecord };
}

export async function requireRecruiterContext() {
  const { user } = await requireRole(["recruiter"]);
  const activeMembership = await getRecruiterMembershipByUserId(user.id);
  return { user, membership: activeMembership };
}
