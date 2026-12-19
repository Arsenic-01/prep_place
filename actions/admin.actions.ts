"use server";

import { cacheLife, cacheTag, revalidatePath } from "next/cache";
import { desc, eq } from "drizzle-orm";

import { db } from "@/db";
import {
  application,
  branch,
  company,
  companyRecruiter,
  eligibilityRules,
  job,
  jobReview,
  jobSkill,
  offer,
  placementDrive,
  placementPolicy,
  prepInteraction,
  skill,
  student,
  studentSkill,
  userProfile,
} from "@/utils/drizzle/schema";
import { requireRole } from "@/lib/auth";
import {
  optimizeBatchCohortsAndWorkshops,
  optimizeWorkshopsConstraintBased,
  type WorkshopOptimizerConfig,
} from "@/lib/cohort-optimizer";
import { jobBranch } from "@/utils/drizzle/schema";
import { getActivePlacementPolicy, invalidatePolicyCache } from "@/lib/policy";
import { CACHE_TAGS, invalidateTags } from "@/lib/cache-tags";

async function fetchAdminDashboardDataCached() {
  "use cache";
  cacheLife("minutes");
  cacheTag(
    CACHE_TAGS.adminDashboard,
    CACHE_TAGS.students,
    CACHE_TAGS.companies,
    CACHE_TAGS.jobs,
    CACHE_TAGS.applications,
    CACHE_TAGS.offers,
    CACHE_TAGS.policy,
  );

  const [students, companies, jobs, apps, offers, recentReviews, activePolicy] =
    await Promise.all([
      db.select().from(student),
      db.select().from(company),
      db
        .select({
          id: job.id,
          title: job.title,
          status: job.status,
          ctc: job.ctc,
          deadline: job.deadline,
          companyName: company.name,
        })
        .from(job)
        .innerJoin(company, eq(job.companyId, company.id))
        .orderBy(desc(job.createdAt)),
      db.select().from(application),
      db.select().from(offer),
      db
        .select({
          id: jobReview.id,
          decision: jobReview.decision,
          comments: jobReview.comments,
          reviewedAt: jobReview.reviewedAt,
          jobTitle: job.title,
          companyName: company.name,
        })
        .from(jobReview)
        .innerJoin(job, eq(jobReview.jobId, job.id))
        .innerJoin(company, eq(job.companyId, company.id))
        .orderBy(desc(jobReview.reviewedAt))
        .limit(5),
      getActivePlacementPolicy(),
    ]);

  const pendingJobs = jobs.filter((j) => j.status === "pending_approval");

  return {
    metrics: {
      totalStudents: students.length,
      totalCompanies: companies.length,
      publishedJobs: jobs.filter((j) => j.status === "published").length,
      pendingApprovals: pendingJobs.length,
      totalApplications: apps.length,
      totalOffers: offers.length,
    },
    pipeline: {
      students: students.length,
      applied: new Set(apps.map((a) => a.studentId)).size,
      shortlisted: new Set(
        apps
          .filter((a) =>
            ["shortlisted", "assessment", "interviewing", "offered", "hired"].includes(
              a.status,
            ),
          )
          .map((a) => a.studentId),
      ).size,
      offered: new Set(
        apps
          .filter((a) => ["offered", "hired"].includes(a.status))
          .map((a) => a.studentId),
      ).size,
      placed: new Set(
        apps.filter((a) => a.status === "hired").map((a) => a.studentId),
      ).size,
    },
    recentReviews,
    pendingJobs,
    activePolicy,
  };
}

export async function getAdminDashboardData() {
  await requireRole(["placement_admin", "super_admin"]);
  return fetchAdminDashboardDataCached();
}

export async function updatePlacementPolicyAction(input: {
  minCtcMultiplier: number;
  maxAcceptedOffers: number;
  allowSameCtcUpgrade: boolean;
}) {
  const { user } = await requireRole(["placement_admin", "super_admin"]);

  if (
    Number.isNaN(input.minCtcMultiplier) ||
    input.minCtcMultiplier < 1 ||
    input.minCtcMultiplier > 10
  ) {
    return {
      success: false,
      error: "Multiplier must be between 1.0 and 10.0.",
    };
  }
  if (
    Number.isNaN(input.maxAcceptedOffers) ||
    input.maxAcceptedOffers < 1 ||
    input.maxAcceptedOffers > 10
  ) {
    return {
      success: false,
      error: "Max accepted offers must be between 1 and 10.",
    };
  }

  try {
    const existing = await db
      .select()
      .from(placementPolicy)
      .where(eq(placementPolicy.isActive, true))
      .limit(1);

    if (existing[0]) {
      await db
        .update(placementPolicy)
        .set({
          minCtcMultiplier: input.minCtcMultiplier.toFixed(2),
          maxAcceptedOffers: Math.round(input.maxAcceptedOffers),
          allowSameCtcUpgrade: input.allowSameCtcUpgrade,
          updatedBy: user.id,
          updatedAt: new Date(),
        })
        .where(eq(placementPolicy.id, existing[0].id));
    } else {
      await db.insert(placementPolicy).values({
        name: "Default Campus Policy",
        minCtcMultiplier: input.minCtcMultiplier.toFixed(2),
        maxAcceptedOffers: Math.round(input.maxAcceptedOffers),
        allowSameCtcUpgrade: input.allowSameCtcUpgrade,
        isActive: true,
        updatedBy: user.id,
      });
    }

    invalidatePolicyCache();
    invalidateTags(
      CACHE_TAGS.adminDashboard,
      CACHE_TAGS.studentDashboard,
      CACHE_TAGS.jobs,
    );
    revalidatePath("/dashboard/admin");
    revalidatePath("/dashboard/student");
    revalidatePath("/dashboard/student/jobs");
    return { success: true };
  } catch (err) {
    console.error("updatePlacementPolicyAction error:", err);
    return {
      success: false,
      error:
        "Run drizzle/002_superadmin_and_enhancements.sql in Supabase first.",
    };
  }
}

async function fetchAdminJobsForApprovalCached() {
  "use cache";
  cacheLife("minutes");
  cacheTag(CACHE_TAGS.jobs, CACHE_TAGS.companies, CACHE_TAGS.applications);

  const [jobs, rules, apps] = await Promise.all([
    db
      .select({
        id: job.id,
        title: job.title,
        description: job.description,
        ctc: job.ctc,
        deadline: job.deadline,
        status: job.status,
        rejectionReason: job.rejectionReason,
        createdAt: job.createdAt,
        companyName: company.name,
      })
      .from(job)
      .innerJoin(company, eq(job.companyId, company.id))
      .orderBy(desc(job.createdAt)),
    db.select().from(eligibilityRules),
    db.select({ id: application.id, jobId: application.jobId }).from(application),
  ]);

  const rulesByJob = new Map(rules.map((r) => [r.jobId, r]));

  return jobs.map((j) => ({
    ...j,
    rules: rulesByJob.get(j.id) ?? null,
    applicantCount: apps.filter((a) => a.jobId === j.id).length,
  }));
}

export async function getAdminJobsForApproval() {
  await requireRole(["placement_admin", "super_admin"]);
  return fetchAdminJobsForApprovalCached();
}

export async function reviewJobPosting(input: {
  jobId: number;
  decision: "approved" | "rejected";
  comments?: string;
}) {
  const { user } = await requireRole(["placement_admin", "super_admin"]);

  try {
    const isApproved = input.decision === "approved";

    await db
      .update(job)
      .set({
        status: isApproved ? "published" : "rejected",
        approvedBy: isApproved ? user.id : null,
        publishedAt: isApproved ? new Date() : null,
        rejectionReason: isApproved ? null : input.comments || "Rejected by TPO",
        updatedAt: new Date(),
      })
      .where(eq(job.id, input.jobId));

    await db.insert(jobReview).values({
      jobId: input.jobId,
      reviewerId: user.id,
      decision: input.decision,
      comments: input.comments || null,
    });

    invalidateTags(
      CACHE_TAGS.jobs,
      CACHE_TAGS.job(input.jobId),
      CACHE_TAGS.adminDashboard,
      CACHE_TAGS.superAdminOverview,
      CACHE_TAGS.recruiterDashboard,
      CACHE_TAGS.studentDashboard,
      CACHE_TAGS.analytics,
      CACHE_TAGS.prep,
    );
    revalidatePath("/dashboard/admin");
    revalidatePath("/dashboard/admin/jobs");
    revalidatePath("/dashboard/recruiter/jobs");
    revalidatePath("/dashboard/student");
    revalidatePath("/dashboard/student/jobs");

    return { success: true };
  } catch (error) {
    console.error("Review job error:", error);
    return { success: false, error: "Failed to review job." };
  }
}

async function fetchAdminStudentsWithApplicationsCached() {
  "use cache";
  cacheLife("minutes");
  cacheTag(
    CACHE_TAGS.students,
    CACHE_TAGS.applications,
    CACHE_TAGS.jobs,
    CACHE_TAGS.companies,
    CACHE_TAGS.branches,
  );

  const [students, apps] = await Promise.all([
    db
      .select({
        id: student.id,
        name: student.name,
        email: student.email,
        branchName: branch.name,
        graduationYear: student.graduationYear,
        cgpa: student.cgpa,
        tenthPct: student.tenthPct,
        twelfthPct: student.twelfthPct,
        backlogs: student.backlogs,
      })
      .from(student)
      .innerJoin(branch, eq(student.branchId, branch.id)),
    db
      .select({
        id: application.id,
        studentId: application.studentId,
        status: application.status,
        appliedAt: application.appliedAt,
        jobId: job.id,
        jobTitle: job.title,
        companyName: company.name,
      })
      .from(application)
      .innerJoin(job, eq(application.jobId, job.id))
      .innerJoin(company, eq(job.companyId, company.id))
      .orderBy(desc(application.appliedAt)),
  ]);

  return students.map((s) => ({
    ...s,
    applications: apps.filter((a) => a.studentId === s.id),
  }));
}

export async function getAdminStudentsWithApplications() {
  await requireRole(["placement_admin", "super_admin"]);
  return fetchAdminStudentsWithApplicationsCached();
}

async function fetchAdminCompaniesAndDrivesCached() {
  "use cache";
  cacheLife("minutes");
  cacheTag(
    CACHE_TAGS.companies,
    CACHE_TAGS.users,
    CACHE_TAGS.drives,
    CACHE_TAGS.jobs,
  );

  const [companies, recruiters, drives, publishedJobs] = await Promise.all([
    db.select().from(company).orderBy(desc(company.createdAt)),
    db
      .select({
        companyId: companyRecruiter.companyId,
        userId: companyRecruiter.userId,
        accessLevel: companyRecruiter.accessLevel,
        membershipStatus: companyRecruiter.membershipStatus,
        displayName: userProfile.displayName,
      })
      .from(companyRecruiter)
      .innerJoin(userProfile, eq(companyRecruiter.userId, userProfile.id)),
    db
      .select({
        id: placementDrive.id,
        title: placementDrive.title,
        driveDate: placementDrive.driveDate,
        venue: placementDrive.venue,
        driveMode: placementDrive.driveMode,
        status: placementDrive.status,
        companyName: company.name,
      })
      .from(placementDrive)
      .innerJoin(company, eq(placementDrive.companyId, company.id))
      .orderBy(desc(placementDrive.driveDate)),
    db
      .select({ id: job.id, title: job.title, companyId: job.companyId })
      .from(job)
      .where(eq(job.status, "published")),
  ]);

  return { companies, recruiters, drives, publishedJobs };
}

export async function getAdminCompaniesAndDrives() {
  await requireRole(["placement_admin", "super_admin"]);
  return fetchAdminCompaniesAndDrivesCached();
}

export async function createCompanyByAdmin(input: {
  name: string;
  industry: string;
  website: string;
  description: string;
}) {
  await requireRole(["placement_admin", "super_admin"]);

  if (!input.name.trim()) {
    return { success: false, error: "Company name is required." };
  }

  try {
    await db.insert(company).values({
      name: input.name.trim(),
      industry: input.industry.trim() || null,
      website: input.website.trim() || null,
      description: input.description.trim() || null,
    });

    invalidateTags(
      CACHE_TAGS.companies,
      CACHE_TAGS.adminDashboard,
      CACHE_TAGS.superAdminOverview,
    );
    revalidatePath("/dashboard/admin/companies");
    revalidatePath("/dashboard/admin");
    return { success: true };
  } catch (error) {
    console.error("Create company error:", error);
    const code =
      (error as { code?: string; cause?: { code?: string } })?.code ??
      (error as { cause?: { code?: string } })?.cause?.code;
    if (code === "23505") {
      return { success: false, error: "A company with this name already exists." };
    }
    return { success: false, error: "Failed to create company." };
  }
}

export async function createPlacementDriveByAdmin(input: {
  companyId: number;
  jobId?: number;
  title: string;
  description: string;
  driveDate: string;
  venue: string;
  driveMode: "online" | "offline" | "hybrid";
}) {
  const { user } = await requireRole(["placement_admin", "super_admin"]);

  if (!input.title.trim() || !input.driveDate) {
    return { success: false, error: "Drive title and date are required." };
  }

  const parsedDate = new Date(input.driveDate);
  if (Number.isNaN(parsedDate.getTime()) || parsedDate.getTime() < Date.now()) {
    return {
      success: false,
      error: "Drive date and time must be in the future.",
    };
  }

  try {
    await db.insert(placementDrive).values({
      companyId: input.companyId,
      jobId: input.jobId || null,
      title: input.title.trim(),
      description: input.description.trim() || null,
      driveDate: new Date(input.driveDate),
      venue: input.venue.trim() || null,
      driveMode: input.driveMode,
      status: "upcoming",
      createdBy: user.id,
    });

    invalidateTags(
      CACHE_TAGS.drives,
      CACHE_TAGS.superAdminOverview,
      CACHE_TAGS.studentDashboard,
      CACHE_TAGS.prep,
    );
    revalidatePath("/dashboard/admin/companies");
    revalidatePath("/dashboard/student");
    return { success: true };
  } catch (error) {
    console.error("Create drive error:", error);
    return { success: false, error: "Failed to create placement drive." };
  }
}

async function fetchAdminAnalyticsDataCached() {
  "use cache";
  cacheLife("minutes");
  cacheTag(
    CACHE_TAGS.analytics,
    CACHE_TAGS.branches,
    CACHE_TAGS.students,
    CACHE_TAGS.skills,
    CACHE_TAGS.jobs,
    CACHE_TAGS.applications,
    CACHE_TAGS.offers,
    CACHE_TAGS.companies,
    CACHE_TAGS.prep,
  );

  const [
    allBranches,
    allStudents,
    allStudentSkills,
    allJobs,
    allJobSkills,
    allApps,
    allOffers,
  ] = await Promise.all([
    db.select().from(branch),
    db
      .select({
        id: student.id,
        name: student.name,
        branchId: student.branchId,
        branchName: branch.name,
        cgpa: student.cgpa,
        tenthPct: student.tenthPct,
        twelfthPct: student.twelfthPct,
        backlogs: student.backlogs,
      })
      .from(student)
      .innerJoin(branch, eq(student.branchId, branch.id)),
    db
      .select({
        studentId: studentSkill.studentId,
        skillName: skill.name,
        proficiency: studentSkill.proficiency,
      })
      .from(studentSkill)
      .innerJoin(skill, eq(studentSkill.skillId, skill.id)),
    db
      .select({
        id: job.id,
        title: job.title,
        status: job.status,
        companyName: company.name,
      })
      .from(job)
      .innerJoin(company, eq(job.companyId, company.id))
      .where(eq(job.status, "published")),
    db
      .select({
        jobId: jobSkill.jobId,
        skillName: skill.name,
        isMandatory: jobSkill.isMandatory,
        minimumProficiency: jobSkill.minimumProficiency,
      })
      .from(jobSkill)
      .innerJoin(skill, eq(jobSkill.skillId, skill.id)),
    db.select().from(application),
    db.select().from(offer),
  ]);

  // Branch-wise placement summary
  const branchStats = allBranches.map((b) => {
    const bStudents = allStudents.filter((s) => s.branchId === b.id);
    const bStudentIds = new Set(bStudents.map((s) => s.id));
    const bApps = allApps.filter((a) => bStudentIds.has(a.studentId));
    const placedIds = new Set(
      bApps.filter((a) => a.status === "hired").map((a) => a.studentId),
    );
    const bAppIds = new Set(bApps.map((a) => a.id));
    const acceptedCtcs = allOffers
      .filter((o) => bAppIds.has(o.applicationId) && o.status === "accepted")
      .map((o) => Number(o.annualCtc))
      .filter((n) => Number.isFinite(n) && n > 0);

    const avgCtc =
      acceptedCtcs.length > 0
        ? Math.round(acceptedCtcs.reduce((a, c) => a + c, 0) / acceptedCtcs.length)
        : null;
    const maxCtc = acceptedCtcs.length > 0 ? Math.max(...acceptedCtcs) : null;

    return {
      branchId: b.id,
      branchName: b.name,
      totalStudents: bStudents.length,
      placedStudents: placedIds.size,
      placementPct:
        bStudents.length > 0
          ? Math.round((placedIds.size / bStudents.length) * 100)
          : 0,
      totalApplications: bApps.length,
      avgCtc,
      maxCtc,
    };
  });

  const [jobBranchRows, jobRuleRows] = await Promise.all([
    db.select().from(jobBranch),
    db.select().from(eligibilityRules),
  ]);
  const ruleByJobId = new Map(jobRuleRows.map((r) => [r.jobId, r]));

  // Build inputs for K-Means cohorts & both Workshop Optimizers
  const cohortStudents = allStudents.map((s) => {
    const profMap: Record<string, number> = {};
    for (const sk of allStudentSkills) {
      if (sk.studentId === s.id) profMap[sk.skillName] = sk.proficiency;
    }
    return {
      studentId: s.id,
      name: s.name,
      branchId: s.branchId,
      branchName: s.branchName,
      cgpa: s.cgpa ? Number(s.cgpa) : null,
      tenthPct: s.tenthPct ? Number(s.tenthPct) : null,
      twelfthPct: s.twelfthPct ? Number(s.twelfthPct) : null,
      backlogs: s.backlogs,
      skillProficiencies: profMap,
    };
  });

  const cohortJobs = allJobs.map((j) => {
    const r = ruleByJobId.get(j.id);
    return {
      jobId: j.id,
      title: j.title,
      companyName: j.companyName,
      allowedBranchIds: jobBranchRows
        .filter((jb) => jb.jobId === j.id)
        .map((jb) => jb.branchId),
      minCgpa: r?.minCgpa ? Number(r.minCgpa) : null,
      minTenthPct: r?.minTenthPct ? Number(r.minTenthPct) : null,
      minTwelfthPct: r?.minTwelfthPct ? Number(r.minTwelfthPct) : null,
      maxBacklogs: r?.maxBacklogs ?? null,
      skills: allJobSkills
        .filter((js) => js.jobId === j.id)
        .map((js) => ({
          skillName: js.skillName,
          isMandatory: js.isMandatory,
          minProficiency: js.minimumProficiency,
        })),
    };
  });

  const optimization = optimizeBatchCohortsAndWorkshops(
    cohortStudents,
    cohortJobs,
    4,
  );

  const institutionalOptimization = optimizeWorkshopsConstraintBased(
    cohortStudents,
    cohortJobs,
    {
      maxWorkshops: 4,
      trainingBudgetInr: 40000,
      maxTotalHours: 24,
      seatCapacityPerWorkshop: Math.max(25, allStudents.length),
      prioritizeZeroEligible: true,
    },
  );

  // Safely read closed-loop prep feedback stats (table added via migration SQL)
  let topFeedbackTopics: { topic: string; watched: number; helpful: number }[] = [];
  try {
    const rows = await db.select().from(prepInteraction);
    const map = new Map<string, { watched: number; helpful: number }>();
    for (const r of rows) {
      const entry = map.get(r.topic) ?? { watched: 0, helpful: 0 };
      if (r.status === "helpful") entry.helpful++;
      else entry.watched++;
      map.set(r.topic, entry);
    }
    topFeedbackTopics = Array.from(map.entries())
      .map(([topic, counts]) => ({ topic, ...counts }))
      .sort((a, b) => b.helpful + b.watched - (a.helpful + a.watched))
      .slice(0, 6);
  } catch {
    topFeedbackTopics = [];
  }

  return {
    branchStats,
    optimization,
    institutionalOptimization,
    cohortStudents,
    cohortJobs,
    topFeedbackTopics,
    totalAcceptedOffers: allOffers.filter((o) => o.status === "accepted").length,
  };
}

export async function getAdminAnalyticsData() {
  await requireRole(["placement_admin", "super_admin"]);
  return fetchAdminAnalyticsDataCached();
}

export async function runWorkshopOptimizerAction(
  config: WorkshopOptimizerConfig,
) {
  await requireRole(["placement_admin", "super_admin"]);
  const base = await fetchAdminAnalyticsDataCached();
  return optimizeWorkshopsConstraintBased(
    base.cohortStudents,
    base.cohortJobs,
    config,
  );
}
