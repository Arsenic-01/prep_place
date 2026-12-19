"use server";

import { cacheLife, cacheTag, revalidatePath } from "next/cache";
import { and, desc, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import {
  application,
  branch,
  company,
  companyRecruiter,
  interviewExperience,
  job,
  offer,
  placementDrive,
  skill,
  student,
  userProfile,
  userRole,
} from "@/utils/drizzle/schema";
import { requireRole } from "@/lib/auth";
import { CACHE_TAGS, invalidateTags } from "@/lib/cache-tags";

function revalidateSuperAdminAll(extraTags: string[] = []) {
  invalidateTags(
    CACHE_TAGS.superAdminOverview,
    CACHE_TAGS.adminDashboard,
    CACHE_TAGS.recruiterDashboard,
    CACHE_TAGS.studentDashboard,
    CACHE_TAGS.users,
    CACHE_TAGS.students,
    CACHE_TAGS.companies,
    CACHE_TAGS.jobs,
    CACHE_TAGS.branches,
    CACHE_TAGS.skills,
    CACHE_TAGS.drives,
    CACHE_TAGS.experiences,
    CACHE_TAGS.analytics,
    ...extraTags,
  );
  revalidatePath("/dashboard/superadmin");
  revalidatePath("/dashboard/superadmin/users");
  revalidatePath("/dashboard/superadmin/jobs");
  revalidatePath("/dashboard/superadmin/data");
  revalidatePath("/dashboard/admin");
  revalidatePath("/dashboard/admin/jobs");
  revalidatePath("/dashboard/admin/students");
  revalidatePath("/dashboard/admin/companies");
  revalidatePath("/dashboard/admin/analytics");
  revalidatePath("/dashboard/student");
  revalidatePath("/dashboard/student/jobs");
  revalidatePath("/dashboard/student/experiences");
  revalidatePath("/dashboard/recruiter");
  revalidatePath("/dashboard/recruiter/jobs");
}

async function fetchSuperAdminOverviewCached() {
  "use cache";
  cacheLife("minutes");
  cacheTag(
    CACHE_TAGS.superAdminOverview,
    CACHE_TAGS.users,
    CACHE_TAGS.students,
    CACHE_TAGS.companies,
    CACHE_TAGS.jobs,
    CACHE_TAGS.applications,
    CACHE_TAGS.offers,
    CACHE_TAGS.drives,
    CACHE_TAGS.branches,
    CACHE_TAGS.skills,
    CACHE_TAGS.experiences,
  );

  const [countsResult, experienceResult] = await Promise.all([
    db.execute(sql`
      SELECT
        (SELECT count(*)::int FROM public.user_profile) AS total_users,
        (SELECT count(*)::int FROM public.student) AS total_students,
        (SELECT count(*)::int FROM public.company) AS total_companies,
        (SELECT count(*)::int FROM public.job) AS total_jobs,
        (SELECT count(*)::int FROM public.job WHERE status = 'published') AS published_jobs,
        (SELECT count(*)::int FROM public.application) AS total_applications,
        (SELECT count(*)::int FROM public.offer) AS total_offers,
        (SELECT count(*)::int FROM public.offer WHERE status = 'accepted') AS accepted_offers,
        (SELECT count(*)::int FROM public.placement_drive) AS total_drives,
        (SELECT count(*)::int FROM public.branch) AS total_branches,
        (SELECT count(*)::int FROM public.skill) AS total_skills,
        (SELECT count(*)::int FROM public.user_role WHERE role_name = 'super_admin') AS role_super_admin,
        (SELECT count(*)::int FROM public.user_role WHERE role_name = 'placement_admin') AS role_placement_admin,
        (SELECT count(*)::int FROM public.user_role WHERE role_name = 'recruiter') AS role_recruiter,
        (SELECT count(*)::int FROM public.user_role WHERE role_name = 'student') AS role_student
    `),
    db
      .execute(sql`SELECT count(*)::int AS cnt FROM public.interview_experience`)
      .catch(() => [{ cnt: 0 }]),
  ]);

  const row = (countsResult[0] ?? {}) as Record<string, number | undefined>;
  const expRow = (experienceResult[0] ?? {}) as Record<string, number | undefined>;

  return {
    totalUsers: Number(row.total_users ?? 0),
    totalStudents: Number(row.total_students ?? 0),
    totalCompanies: Number(row.total_companies ?? 0),
    totalJobs: Number(row.total_jobs ?? 0),
    publishedJobs: Number(row.published_jobs ?? 0),
    totalApplications: Number(row.total_applications ?? 0),
    totalOffers: Number(row.total_offers ?? 0),
    acceptedOffers: Number(row.accepted_offers ?? 0),
    totalDrives: Number(row.total_drives ?? 0),
    totalBranches: Number(row.total_branches ?? 0),
    totalSkills: Number(row.total_skills ?? 0),
    totalExperiences: Number(expRow.cnt ?? 0),
    roleCounts: {
      super_admin: Number(row.role_super_admin ?? 0),
      placement_admin: Number(row.role_placement_admin ?? 0),
      recruiter: Number(row.role_recruiter ?? 0),
      student: Number(row.role_student ?? 0),
    },
  };
}

export async function getSuperAdminOverview() {
  await requireRole(["super_admin"]);
  return fetchSuperAdminOverviewCached();
}

// ─── Users, Roles, Students & Recruiter Memberships CRUD ─────

async function fetchSuperAdminUsersDataCached() {
  "use cache";
  cacheLife("minutes");
  cacheTag(
    CACHE_TAGS.users,
    CACHE_TAGS.students,
    CACHE_TAGS.branches,
    CACHE_TAGS.companies,
  );

  const res = await db.execute(sql`
    SELECT json_build_object(
      'profiles', coalesce((SELECT json_agg(t) FROM (SELECT id, display_name, phone, created_at, updated_at FROM public.user_profile ORDER BY created_at DESC) t), '[]'::json),
      'roles', coalesce((SELECT json_agg(t) FROM (SELECT user_id, role_name FROM public.user_role) t), '[]'::json),
      'students', coalesce((SELECT json_agg(t) FROM (SELECT id, name, email, branch_id, graduation_year, cgpa, tenth_pct, twelfth_pct, backlogs, user_id FROM public.student ORDER BY id DESC) t), '[]'::json),
      'branches', coalesce((SELECT json_agg(t) FROM (SELECT id, name FROM public.branch) t), '[]'::json),
      'companies', coalesce((SELECT json_agg(t) FROM (SELECT id, name FROM public.company) t), '[]'::json),
      'memberships', coalesce((SELECT json_agg(t) FROM (SELECT company_id, user_id, access_level, membership_status FROM public.company_recruiter) t), '[]'::json)
    ) AS payload
  `);

  const payload = ((res[0] as { payload?: Record<string, unknown[]> } | undefined)?.payload ?? {}) as {
    profiles?: Array<{
      id: string;
      display_name: string | null;
      phone: string | null;
      created_at: string;
      updated_at: string;
    }>;
    roles?: Array<{ user_id: string; role_name: string }>;
    students?: Array<{
      id: number;
      name: string;
      email: string;
      branch_id: number;
      graduation_year: number;
      cgpa: string | null;
      tenth_pct: string | null;
      twelfth_pct: string | null;
      backlogs: number;
      user_id: string | null;
    }>;
    branches?: Array<{ id: number; name: string }>;
    companies?: Array<{ id: number; name: string }>;
    memberships?: Array<{
      company_id: number;
      user_id: string;
      access_level: string;
      membership_status: string;
    }>;
  };

  const profiles = payload.profiles ?? [];
  const roles = payload.roles ?? [];
  const rawStudents = payload.students ?? [];
  const branches = payload.branches ?? [];
  const companies = payload.companies ?? [];
  const memberships = payload.memberships ?? [];

  const enrichedUsers = profiles.map((p) => ({
    id: p.id,
    displayName: p.display_name,
    phone: p.phone,
    createdAt: new Date(p.created_at),
    updatedAt: new Date(p.updated_at),
    roles: roles.filter((r) => r.user_id === p.id).map((r) => r.role_name),
    companies: memberships
      .filter((m) => m.user_id === p.id)
      .map((m) => ({
        companyId: m.company_id,
        companyName:
          companies.find((c) => c.id === m.company_id)?.name ?? "Unknown",
        accessLevel: m.access_level,
        membershipStatus: m.membership_status,
      })),
  }));

  const students = rawStudents.map((s) => ({
    id: s.id,
    name: s.name,
    email: s.email,
    branchId: s.branch_id,
    graduationYear: s.graduation_year,
    cgpa: s.cgpa !== null && s.cgpa !== undefined ? String(s.cgpa) : null,
    tenthPct:
      s.tenth_pct !== null && s.tenth_pct !== undefined ? String(s.tenth_pct) : null,
    twelfthPct:
      s.twelfth_pct !== null && s.twelfth_pct !== undefined
        ? String(s.twelfth_pct)
        : null,
    backlogs: s.backlogs,
    userId: s.user_id,
  }));

  return {
    users: enrichedUsers,
    students,
    branches,
    companies,
  };
}

export async function getSuperAdminUsersData() {
  await requireRole(["super_admin"]);
  return fetchSuperAdminUsersDataCached();
}

export async function updateUserProfileBySuperAdmin(input: {
  userId: string;
  displayName: string;
  phone: string;
}) {
  await requireRole(["super_admin"]);
  try {
    await db
      .update(userProfile)
      .set({
        displayName: input.displayName.trim() || null,
        phone: input.phone.trim() || null,
        updatedAt: new Date(),
      })
      .where(eq(userProfile.id, input.userId));
    revalidateSuperAdminAll();
    return { success: true };
  } catch (err) {
    console.error(err);
    return { success: false, error: "Failed to update user profile." };
  }
}

export async function assignRoleBySuperAdmin(input: {
  userId: string;
  roleName: "student" | "placement_admin" | "recruiter" | "super_admin";
}) {
  const { user } = await requireRole(["super_admin"]);
  try {
    await db
      .insert(userRole)
      .values({
        userId: input.userId,
        roleName: input.roleName,
        assignedBy: user.id,
      })
      .onConflictDoNothing();
    revalidateSuperAdminAll();
    return { success: true };
  } catch (err) {
    console.error(err);
    return {
      success: false,
      error:
        "Failed to assign role (if assigning super_admin, run drizzle/002_superadmin_and_enhancements.sql first).",
    };
  }
}

export async function removeRoleBySuperAdmin(input: {
  userId: string;
  roleName: string;
}) {
  const { user } = await requireRole(["super_admin"]);
  if (input.userId === user.id && input.roleName === "super_admin") {
    return {
      success: false,
      error: "You cannot remove your own super_admin role.",
    };
  }
  try {
    await db
      .delete(userRole)
      .where(
        and(
          eq(userRole.userId, input.userId),
          eq(userRole.roleName, input.roleName),
        ),
      );
    revalidateSuperAdminAll();
    return { success: true };
  } catch (err) {
    console.error(err);
    return { success: false, error: "Failed to remove role." };
  }
}

export async function deleteUserProfileBySuperAdmin(userId: string) {
  const { user } = await requireRole(["super_admin"]);
  if (userId === user.id) {
    return { success: false, error: "You cannot delete your own profile." };
  }
  try {
    await db.delete(userProfile).where(eq(userProfile.id, userId));
    revalidateSuperAdminAll();
    return { success: true };
  } catch (err) {
    console.error(err);
    return { success: false, error: "Failed to delete user profile." };
  }
}

export async function assignRecruiterCompanyBySuperAdmin(input: {
  userId: string;
  companyId: number;
}) {
  const { user } = await requireRole(["super_admin"]);
  try {
    await db
      .insert(companyRecruiter)
      .values({
        userId: input.userId,
        companyId: input.companyId,
        accessLevel: "recruiter",
        membershipStatus: "active",
        invitedBy: user.id,
      })
      .onConflictDoUpdate({
        target: [companyRecruiter.companyId, companyRecruiter.userId],
        set: { membershipStatus: "active", updatedAt: new Date() },
      });
    revalidateSuperAdminAll();
    return { success: true };
  } catch (err) {
    console.error(err);
    return { success: false, error: "Failed to assign company." };
  }
}

export async function removeRecruiterCompanyBySuperAdmin(input: {
  userId: string;
  companyId: number;
}) {
  await requireRole(["super_admin"]);
  try {
    await db
      .delete(companyRecruiter)
      .where(
        and(
          eq(companyRecruiter.userId, input.userId),
          eq(companyRecruiter.companyId, input.companyId),
        ),
      );
    revalidateSuperAdminAll();
    return { success: true };
  } catch (err) {
    console.error(err);
    return { success: false, error: "Failed to remove company assignment." };
  }
}

export async function upsertStudentBySuperAdmin(input: {
  id?: number;
  name: string;
  email: string;
  branchId: number;
  graduationYear: number;
  cgpa?: string;
  tenthPct?: string;
  twelfthPct?: string;
  backlogs: number;
  userId?: string;
}) {
  await requireRole(["super_admin"]);
  if (!input.name.trim() || !input.email.trim()) {
    return { success: false, error: "Name and email are required." };
  }

  try {
    const payload = {
      name: input.name.trim(),
      email: input.email.trim(),
      branchId: input.branchId,
      graduationYear: input.graduationYear,
      cgpa: input.cgpa?.trim() || null,
      tenthPct: input.tenthPct?.trim() || null,
      twelfthPct: input.twelfthPct?.trim() || null,
      backlogs: Math.max(0, input.backlogs || 0),
      userId: input.userId?.trim() || null,
    };

    if (input.id) {
      await db.update(student).set(payload).where(eq(student.id, input.id));
    } else {
      await db.insert(student).values(payload);
    }
    revalidateSuperAdminAll();
    return { success: true };
  } catch (err) {
    console.error(err);
    return { success: false, error: "Failed to save student record." };
  }
}

export async function deleteStudentBySuperAdmin(studentId: number) {
  await requireRole(["super_admin"]);
  try {
    await db.delete(student).where(eq(student.id, studentId));
    revalidateSuperAdminAll();
    return { success: true };
  } catch (err) {
    console.error(err);
    return { success: false, error: "Failed to delete student." };
  }
}

// ─── Jobs & Companies CRUD ───────────────────────────────────

async function fetchSuperAdminJobsCompaniesDataCached() {
  "use cache";
  cacheLife("minutes");
  cacheTag(CACHE_TAGS.companies, CACHE_TAGS.jobs, CACHE_TAGS.applications);

  const [companies, jobs, apps] = await Promise.all([
    db.select().from(company).orderBy(desc(company.createdAt)),
    db
      .select({
        id: job.id,
        companyId: job.companyId,
        companyName: company.name,
        title: job.title,
        description: job.description,
        ctc: job.ctc,
        deadline: job.deadline,
        status: job.status,
      })
      .from(job)
      .innerJoin(company, eq(job.companyId, company.id))
      .orderBy(desc(job.createdAt)),
    db.select({ id: application.id, jobId: application.jobId }).from(application),
  ]);

  return {
    companies,
    jobs: jobs.map((j) => ({
      ...j,
      applicantCount: apps.filter((a) => a.jobId === j.id).length,
    })),
  };
}

export async function getSuperAdminJobsCompaniesData() {
  await requireRole(["super_admin"]);
  return fetchSuperAdminJobsCompaniesDataCached();
}

export async function superUpsertJobAction(input: {
  id?: number;
  companyId: number;
  title: string;
  description: string;
  ctc: string;
  deadline: string;
  status: string;
}) {
  const { user } = await requireRole(["super_admin"]);
  if (!input.title.trim() || !input.deadline) {
    return { success: false, error: "Title and deadline are required." };
  }
  const parsedDeadline = new Date(input.deadline);
  if (Number.isNaN(parsedDeadline.getTime())) {
    return { success: false, error: "Invalid deadline date." };
  }

  try {
    if (input.id) {
      await db
        .update(job)
        .set({
          companyId: input.companyId,
          title: input.title.trim(),
          description: input.description.trim() || null,
          ctc: input.ctc.trim() || null,
          deadline: parsedDeadline,
          status: input.status,
          publishedAt: input.status === "published" ? new Date() : null,
          updatedAt: new Date(),
        })
        .where(eq(job.id, input.id));
    } else {
      await db.insert(job).values({
        companyId: input.companyId,
        title: input.title.trim(),
        description: input.description.trim() || null,
        ctc: input.ctc.trim() || null,
        deadline: parsedDeadline,
        status: input.status,
        createdBy: user.id,
        publishedAt: input.status === "published" ? new Date() : null,
      });
    }
    revalidateSuperAdminAll();
    return { success: true };
  } catch (err) {
    console.error(err);
    return { success: false, error: "Failed to save job." };
  }
}

export async function superDeleteJobAction(jobId: number) {
  await requireRole(["super_admin"]);
  try {
    await db.delete(job).where(eq(job.id, jobId));
    revalidateSuperAdminAll();
    return { success: true };
  } catch (err) {
    console.error(err);
    return { success: false, error: "Failed to delete job." };
  }
}

export async function superUpsertCompanyAction(input: {
  id?: number;
  name: string;
  industry: string;
  website: string;
  isActive: boolean;
}) {
  await requireRole(["super_admin"]);
  if (!input.name.trim()) {
    return { success: false, error: "Company name is required." };
  }
  try {
    if (input.id) {
      await db
        .update(company)
        .set({
          name: input.name.trim(),
          industry: input.industry.trim() || null,
          website: input.website.trim() || null,
          isActive: input.isActive,
          updatedAt: new Date(),
        })
        .where(eq(company.id, input.id));
    } else {
      await db.insert(company).values({
        name: input.name.trim(),
        industry: input.industry.trim() || null,
        website: input.website.trim() || null,
        isActive: input.isActive,
      });
    }
    revalidateSuperAdminAll();
    return { success: true };
  } catch (err) {
    console.error(err);
    return { success: false, error: "Failed to save company." };
  }
}

export async function superDeleteCompanyAction(companyId: number) {
  await requireRole(["super_admin"]);
  try {
    await db.delete(company).where(eq(company.id, companyId));
    revalidateSuperAdminAll();
    return { success: true };
  } catch (err) {
    console.error(err);
    return { success: false, error: "Failed to delete company." };
  }
}

// ─── Master Data CRUD (Branches, Skills, Drives, Experiences) ─

async function fetchSuperAdminMasterDataCached() {
  "use cache";
  cacheLife("minutes");
  cacheTag(
    CACHE_TAGS.branches,
    CACHE_TAGS.skills,
    CACHE_TAGS.drives,
    CACHE_TAGS.companies,
    CACHE_TAGS.experiences,
  );

  const [branches, skills, drives] = await Promise.all([
    db.select().from(branch),
    db.select().from(skill),
    db
      .select({
        id: placementDrive.id,
        title: placementDrive.title,
        companyName: company.name,
        driveDate: placementDrive.driveDate,
        driveMode: placementDrive.driveMode,
        status: placementDrive.status,
      })
      .from(placementDrive)
      .innerJoin(company, eq(placementDrive.companyId, company.id))
      .orderBy(desc(placementDrive.driveDate)),
  ]);

  let experiences: {
    id: number;
    companyName: string;
    roleTitle: string;
    roundType: string;
    difficulty: string;
    questions: string;
  }[] = [];
  try {
    experiences = await db
      .select({
        id: interviewExperience.id,
        companyName: company.name,
        roleTitle: interviewExperience.roleTitle,
        roundType: interviewExperience.roundType,
        difficulty: interviewExperience.difficulty,
        questions: interviewExperience.questions,
      })
      .from(interviewExperience)
      .innerJoin(company, eq(interviewExperience.companyId, company.id))
      .orderBy(desc(interviewExperience.createdAt));
  } catch {
    experiences = [];
  }

  return { branches, skills, drives, experiences };
}

export async function getSuperAdminMasterData() {
  await requireRole(["super_admin"]);
  return fetchSuperAdminMasterDataCached();
}

export async function createBranchBySuperAdmin(name: string) {
  await requireRole(["super_admin"]);
  if (!name.trim()) return { success: false, error: "Branch name is required." };
  try {
    await db.insert(branch).values({ name: name.trim() });
    revalidateSuperAdminAll();
    return { success: true };
  } catch {
    return { success: false, error: "Branch already exists or failed." };
  }
}

export async function deleteBranchBySuperAdmin(id: number) {
  await requireRole(["super_admin"]);
  try {
    await db.delete(branch).where(eq(branch.id, id));
    revalidateSuperAdminAll();
    return { success: true };
  } catch {
    return {
      success: false,
      error: "Cannot delete branch referenced by students (ON DELETE RESTRICT).",
    };
  }
}

export async function createSkillBySuperAdmin(name: string, category: string) {
  await requireRole(["super_admin"]);
  if (!name.trim()) return { success: false, error: "Skill name is required." };
  try {
    await db
      .insert(skill)
      .values({ name: name.trim(), category: category.trim() || "General" });
    revalidateSuperAdminAll();
    return { success: true };
  } catch {
    return { success: false, error: "Skill already exists or failed." };
  }
}

export async function deleteSkillBySuperAdmin(id: number) {
  await requireRole(["super_admin"]);
  try {
    await db.delete(skill).where(eq(skill.id, id));
    revalidateSuperAdminAll();
    return { success: true };
  } catch {
    return { success: false, error: "Failed to delete skill." };
  }
}

export async function deleteDriveBySuperAdmin(id: number) {
  await requireRole(["super_admin"]);
  try {
    await db.delete(placementDrive).where(eq(placementDrive.id, id));
    revalidateSuperAdminAll();
    return { success: true };
  } catch {
    return { success: false, error: "Failed to delete drive." };
  }
}

export async function deleteExperienceBySuperAdmin(id: number) {
  await requireRole(["super_admin"]);
  try {
    await db
      .delete(interviewExperience)
      .where(eq(interviewExperience.id, id));
    revalidateSuperAdminAll();
    return { success: true };
  } catch {
    return { success: false, error: "Failed to delete experience." };
  }
}
