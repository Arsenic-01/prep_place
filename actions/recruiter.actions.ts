"use server";

import { cacheLife, cacheTag, revalidatePath } from "next/cache";
import { and, asc, desc, eq, inArray } from "drizzle-orm";

import { db } from "@/db";
import {
  application,
  applicationStatusHistory,
  branch,
  eligibilityRules,
  interview,
  interviewRound,
  job,
  jobBranch,
  jobSkill,
  offer,
  skill,
  student,
  studentSkill,
} from "@/utils/drizzle/schema";
import { requireRecruiterContext } from "@/lib/auth";
import { CACHE_TAGS, invalidateTags } from "@/lib/cache-tags";

async function fetchRecruiterDashboardDataCached(companyId: number) {
  "use cache";
  cacheLife("minutes");
  cacheTag(
    CACHE_TAGS.recruiterDashboard,
    CACHE_TAGS.jobs,
    CACHE_TAGS.applications,
    CACHE_TAGS.students,
  );

  const jobs = await db
    .select()
    .from(job)
    .where(eq(job.companyId, companyId))
    .orderBy(desc(job.createdAt));

  const jobIds = jobs.map((j) => j.id);
  const apps =
    jobIds.length > 0
      ? await db
          .select({
            id: application.id,
            jobId: application.jobId,
            status: application.status,
            appliedAt: application.appliedAt,
            studentName: student.name,
            studentEmail: student.email,
            cgpa: student.cgpa,
            jobTitle: job.title,
          })
          .from(application)
          .innerJoin(student, eq(application.studentId, student.id))
          .innerJoin(job, eq(application.jobId, job.id))
          .where(inArray(application.jobId, jobIds))
          .orderBy(desc(application.appliedAt))
      : [];

  return { jobs, apps };
}

export async function getRecruiterDashboardData() {
  const { membership } = await requireRecruiterContext();
  if (!membership) return null;

  const { jobs, apps } = await fetchRecruiterDashboardDataCached(
    membership.companyId,
  );

  return {
    membership,
    metrics: {
      totalJobs: jobs.length,
      publishedJobs: jobs.filter((j) => j.status === "published").length,
      pendingApproval: jobs.filter((j) => j.status === "pending_approval")
        .length,
      totalApplicants: apps.length,
    },
    funnel: {
      submitted: apps.filter((a) => a.status === "submitted").length,
      shortlisted: apps.filter((a) =>
        ["under_review", "shortlisted"].includes(a.status),
      ).length,
      assessment: apps.filter((a) => a.status === "assessment").length,
      interviewing: apps.filter((a) => a.status === "interviewing").length,
      offered: apps.filter((a) => a.status === "offered").length,
      hired: apps.filter((a) => a.status === "hired").length,
      rejected: apps.filter((a) =>
        ["rejected", "withdrawn"].includes(a.status),
      ).length,
    },
    recentJobs: jobs.slice(0, 5),
    recentApplicants: apps.slice(0, 6),
  };
}

export async function getJobFormMasterData() {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.branches, CACHE_TAGS.skills);

  const [branches, skills] = await Promise.all([
    db.select().from(branch),
    db.select().from(skill),
  ]);
  return { branches, skills };
}

export async function createRecruiterJob(input: {
  title: string;
  description: string;
  ctc: string;
  deadline: string;
  minCgpa: string;
  minTenthPct: string;
  minTwelfthPct: string;
  maxBacklogs: string;
  branchIds: number[];
  skills: {
    skillId?: number;
    skillName?: string;
    isMandatory: boolean;
    minimumProficiency: number;
  }[];
  rounds: { name: string; roundType: string; instructions: string }[];
  submitForApproval: boolean;
}) {
  const { user, membership } = await requireRecruiterContext();
  if (!membership) {
    return {
      success: false,
      error: "Your account is not linked to any company.",
    };
  }

  const parsedDeadline = new Date(input.deadline);
  if (Number.isNaN(parsedDeadline.getTime()) || parsedDeadline.getTime() < Date.now()) {
    return { success: false, error: "Application deadline must be in the future." };
  }
  if (input.ctc && (Number.isNaN(Number(input.ctc)) || Number(input.ctc) < 0)) {
    return { success: false, error: "CTC must be a non-negative number." };
  }
  if (input.minCgpa && (Number.isNaN(Number(input.minCgpa)) || Number(input.minCgpa) < 0 || Number(input.minCgpa) > 10)) {
    return { success: false, error: "Min CGPA must be between 0 and 10." };
  }
  if (input.minTenthPct && (Number.isNaN(Number(input.minTenthPct)) || Number(input.minTenthPct) < 0 || Number(input.minTenthPct) > 100)) {
    return { success: false, error: "Min 10th % must be between 0 and 100." };
  }
  if (input.minTwelfthPct && (Number.isNaN(Number(input.minTwelfthPct)) || Number(input.minTwelfthPct) < 0 || Number(input.minTwelfthPct) > 100)) {
    return { success: false, error: "Min 12th % must be between 0 and 100." };
  }
  if (input.maxBacklogs && (Number.isNaN(Number(input.maxBacklogs)) || Number(input.maxBacklogs) < 0)) {
    return { success: false, error: "Max backlogs cannot be negative." };
  }

  try {
    const [createdJob] = await db
      .insert(job)
      .values({
        companyId: membership.companyId,
        title: input.title.trim(),
        description: input.description.trim() || null,
        ctc: input.ctc ? input.ctc : null,
        deadline: parsedDeadline,
        status: input.submitForApproval ? "pending_approval" : "draft",
        createdBy: user.id,
      })
      .returning();

    await db.insert(eligibilityRules).values({
      jobId: createdJob.id,
      minCgpa: input.minCgpa || null,
      minTenthPct: input.minTenthPct || null,
      minTwelfthPct: input.minTwelfthPct || null,
      maxBacklogs: input.maxBacklogs ? Number(input.maxBacklogs) : null,
    });

    if (input.branchIds.length > 0) {
      await db.insert(jobBranch).values(
        input.branchIds.map((branchId) => ({
          jobId: createdJob.id,
          branchId,
        })),
      );
    }

    if (input.skills.length > 0) {
      const allSkills = await db.select().from(skill);
      const skillByLower = new Map(
        allSkills.map((s) => [s.name.trim().toLowerCase(), s]),
      );

      const resolvedSkillRows: {
        jobId: number;
        skillId: number;
        isMandatory: boolean;
        minimumProficiency: number;
      }[] = [];
      const seenSkillIds = new Set<number>();

      for (const s of input.skills) {
        let targetId = s.skillId;
        if (!targetId && s.skillName?.trim()) {
          const cleanName = s.skillName.trim();
          const existing = skillByLower.get(cleanName.toLowerCase());
          if (existing) {
            targetId = existing.id;
          } else {
            const [inserted] = await db
              .insert(skill)
              .values({ name: cleanName, category: "Technical" })
              .onConflictDoNothing()
              .returning();
            if (inserted) {
              targetId = inserted.id;
              skillByLower.set(cleanName.toLowerCase(), inserted);
            } else {
              const found = await db
                .select()
                .from(skill)
                .where(eq(skill.name, cleanName))
                .limit(1);
              if (found[0]) {
                targetId = found[0].id;
                skillByLower.set(cleanName.toLowerCase(), found[0]);
              }
            }
          }
        }

        if (targetId && !seenSkillIds.has(targetId)) {
          seenSkillIds.add(targetId);
          resolvedSkillRows.push({
            jobId: createdJob.id,
            skillId: targetId,
            isMandatory: s.isMandatory,
            minimumProficiency: s.minimumProficiency,
          });
        }
      }

      if (resolvedSkillRows.length > 0) {
        await db
          .insert(jobSkill)
          .values(resolvedSkillRows)
          .onConflictDoNothing();
      }
    }

    if (input.rounds.length > 0) {
      await db.insert(interviewRound).values(
        input.rounds.map((r, idx) => ({
          jobId: createdJob.id,
          roundNumber: idx + 1,
          name: r.name.trim(),
          roundType: r.roundType || "other",
          instructions: r.instructions.trim() || null,
          createdBy: user.id,
        })),
      );
    }

    invalidateTags(
      CACHE_TAGS.jobs,
      CACHE_TAGS.skills,
      CACHE_TAGS.recruiterDashboard,
      CACHE_TAGS.adminDashboard,
      CACHE_TAGS.superAdminOverview,
      CACHE_TAGS.analytics,
      CACHE_TAGS.prep,
    );
    revalidatePath("/dashboard/recruiter");
    revalidatePath("/dashboard/recruiter/jobs");
    revalidatePath("/dashboard/admin/jobs");

    return { success: true, jobId: createdJob.id };
  } catch (error) {
    console.error("Create job error:", error);
    return { success: false, error: "Failed to create job posting." };
  }
}

export async function submitJobForApproval(jobId: number) {
  const { membership } = await requireRecruiterContext();
  if (!membership) return { success: false, error: "Unauthorized" };

  await db
    .update(job)
    .set({ status: "pending_approval", updatedAt: new Date() })
    .where(and(eq(job.id, jobId), eq(job.companyId, membership.companyId)));

  invalidateTags(
    CACHE_TAGS.jobs,
    CACHE_TAGS.job(jobId),
    CACHE_TAGS.recruiterDashboard,
    CACHE_TAGS.adminDashboard,
    CACHE_TAGS.superAdminOverview,
  );
  revalidatePath("/dashboard/recruiter/jobs");
  revalidatePath("/dashboard/admin/jobs");
  return { success: true };
}

async function fetchRecruiterJobsCached(companyId: number) {
  "use cache";
  cacheLife("minutes");
  cacheTag(CACHE_TAGS.jobs, CACHE_TAGS.applications, CACHE_TAGS.recruiterDashboard);

  const jobs = await db
    .select()
    .from(job)
    .where(eq(job.companyId, companyId))
    .orderBy(desc(job.createdAt));

  if (jobs.length === 0) return [];
  const jobIds = jobs.map((j) => j.id);

  const [apps, rounds] = await Promise.all([
    db
      .select({ id: application.id, jobId: application.jobId })
      .from(application)
      .where(inArray(application.jobId, jobIds)),
    db
      .select()
      .from(interviewRound)
      .where(inArray(interviewRound.jobId, jobIds))
      .orderBy(asc(interviewRound.roundNumber)),
  ]);

  return jobs.map((j) => ({
    ...j,
    applicantCount: apps.filter((a) => a.jobId === j.id).length,
    rounds: rounds.filter((r) => r.jobId === j.id),
  }));
}

export async function getRecruiterJobs() {
  const { membership } = await requireRecruiterContext();
  if (!membership) return [];
  return fetchRecruiterJobsCached(membership.companyId);
}

async function fetchRecruiterApplicantsCached(
  companyId: number,
  jobIdFilter?: number,
) {
  "use cache";
  cacheLife("minutes");
  cacheTag(
    CACHE_TAGS.jobs,
    CACHE_TAGS.applications,
    CACHE_TAGS.interviews,
    CACHE_TAGS.offers,
    CACHE_TAGS.students,
    CACHE_TAGS.skills,
    CACHE_TAGS.recruiterDashboard,
  );

  const companyJobs = await db
    .select()
    .from(job)
    .where(eq(job.companyId, companyId))
    .orderBy(desc(job.createdAt));

  const targetJobIds = jobIdFilter
    ? companyJobs.filter((j) => j.id === jobIdFilter).map((j) => j.id)
    : companyJobs.map((j) => j.id);

  if (targetJobIds.length === 0) {
    return { jobs: companyJobs, applicants: [] };
  }

  const apps = await db
    .select({
      id: application.id,
      jobId: application.jobId,
      status: application.status,
      appliedAt: application.appliedAt,
      jobTitle: job.title,
      studentId: student.id,
      studentName: student.name,
      studentEmail: student.email,
      branchName: branch.name,
      cgpa: student.cgpa,
      tenthPct: student.tenthPct,
      twelfthPct: student.twelfthPct,
      backlogs: student.backlogs,
    })
    .from(application)
    .innerJoin(job, eq(application.jobId, job.id))
    .innerJoin(student, eq(application.studentId, student.id))
    .innerJoin(branch, eq(student.branchId, branch.id))
    .where(inArray(application.jobId, targetJobIds))
    .orderBy(desc(application.appliedAt));

  const appIds = apps.map((a) => a.id);
  const studentIds = Array.from(new Set(apps.map((a) => a.studentId)));

  const [rounds, interviews, offers, sSkills] = await Promise.all([
    db
      .select()
      .from(interviewRound)
      .where(inArray(interviewRound.jobId, targetJobIds))
      .orderBy(asc(interviewRound.roundNumber)),
    appIds.length > 0
      ? db
          .select()
          .from(interview)
          .where(inArray(interview.applicationId, appIds))
      : Promise.resolve([]),
    appIds.length > 0
      ? db.select().from(offer).where(inArray(offer.applicationId, appIds))
      : Promise.resolve([]),
    studentIds.length > 0
      ? db
          .select({
            studentId: studentSkill.studentId,
            skillName: skill.name,
            proficiency: studentSkill.proficiency,
          })
          .from(studentSkill)
          .innerJoin(skill, eq(studentSkill.skillId, skill.id))
          .where(inArray(studentSkill.studentId, studentIds))
      : Promise.resolve([]),
  ]);

  const enriched = apps.map((app) => ({
    ...app,
    skills: sSkills.filter((s) => s.studentId === app.studentId),
    jobRounds: rounds.filter((r) => r.jobId === app.jobId),
    interviews: interviews.filter((i) => i.applicationId === app.id),
    offers: offers.filter((o) => o.applicationId === app.id),
  }));

  return { jobs: companyJobs, applicants: enriched };
}

export async function getRecruiterApplicants(jobIdFilter?: number) {
  const { membership } = await requireRecruiterContext();
  if (!membership) return null;
  return fetchRecruiterApplicantsCached(membership.companyId, jobIdFilter);
}

export async function updateApplicantProgress(input: {
  applicationId: number;
  newStatus: string;
  note?: string;
  roundId?: number;
  roundResult?: "pending" | "pass" | "fail" | "on_hold" | "no_show";
  roundStatus?: "scheduled" | "completed" | "cancelled" | "rescheduled";
  scheduledAt?: string;
  meetingUrl?: string;
  score?: string;
  feedback?: string;
}) {
  const { user, membership } = await requireRecruiterContext();
  if (!membership) return { success: false, error: "Unauthorized" };

  if (
    input.scheduledAt &&
    (input.roundStatus === "scheduled" || input.roundStatus === "rescheduled")
  ) {
    const parsed = new Date(input.scheduledAt);
    if (Number.isNaN(parsed.getTime()) || parsed.getTime() < Date.now()) {
      return {
        success: false,
        error: "Interview date and time must be in the future.",
      };
    }
  }
  if (input.score) {
    const sc = Number(input.score);
    if (Number.isNaN(sc) || sc < 0 || sc > 100) {
      return { success: false, error: "Score must be between 0 and 100." };
    }
  }

  try {
    const existing = await db
      .select({
        id: application.id,
        status: application.status,
        companyId: job.companyId,
      })
      .from(application)
      .innerJoin(job, eq(application.jobId, job.id))
      .where(eq(application.id, input.applicationId))
      .limit(1);

    if (!existing[0] || existing[0].companyId !== membership.companyId) {
      return { success: false, error: "Application not found." };
    }

    if (input.roundId) {
      const existingIv = await db
        .select()
        .from(interview)
        .where(
          and(
            eq(interview.applicationId, input.applicationId),
            eq(interview.interviewRoundId, input.roundId),
          ),
        )
        .limit(1);

      if (existingIv[0]) {
        await db
          .update(interview)
          .set({
            status: input.roundStatus ?? existingIv[0].status,
            result: input.roundResult ?? existingIv[0].result,
            scheduledAt: input.scheduledAt
              ? new Date(input.scheduledAt)
              : existingIv[0].scheduledAt,
            meetingUrl: input.meetingUrl ?? existingIv[0].meetingUrl,
            score: input.score || existingIv[0].score,
            feedback: input.feedback ?? existingIv[0].feedback,
            updatedAt: new Date(),
          })
          .where(eq(interview.id, existingIv[0].id));
      } else {
        await db.insert(interview).values({
          applicationId: input.applicationId,
          interviewRoundId: input.roundId,
          status: input.roundStatus ?? "scheduled",
          result: input.roundResult ?? "pending",
          scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : null,
          meetingUrl: input.meetingUrl || null,
          score: input.score || null,
          feedback: input.feedback || null,
          createdBy: user.id,
        });
      }
    }

    await db
      .update(application)
      .set({ status: input.newStatus, updatedAt: new Date() })
      .where(eq(application.id, input.applicationId));

    invalidateTags(
      CACHE_TAGS.applications,
      CACHE_TAGS.interviews,
      CACHE_TAGS.recruiterDashboard,
      CACHE_TAGS.studentDashboard,
      CACHE_TAGS.adminDashboard,
      CACHE_TAGS.analytics,
      CACHE_TAGS.prep,
    );
    revalidatePath("/dashboard/recruiter/applicants");
    revalidatePath("/dashboard/recruiter");
    revalidatePath("/dashboard/student/applications");
    revalidatePath("/dashboard/student");
    revalidatePath("/dashboard/admin/students");
    revalidatePath("/dashboard/admin/analytics");

    return { success: true };
  } catch (error) {
    console.error("Update applicant progress error:", error);
    return { success: false, error: "Failed to update applicant progress." };
  }
}

export async function issueOfferToApplicant(input: {
  applicationId: number;
  annualCtc: string;
  notes?: string;
}) {
  const { user, membership } = await requireRecruiterContext();
  if (!membership) return { success: false, error: "Unauthorized" };

  const ctcNum = Number(input.annualCtc);
  if (!input.annualCtc || Number.isNaN(ctcNum) || ctcNum <= 0) {
    return { success: false, error: "Annual CTC must be a positive number." };
  }

  try {
    const existing = await db
      .select({
        id: application.id,
        status: application.status,
        companyId: job.companyId,
      })
      .from(application)
      .innerJoin(job, eq(application.jobId, job.id))
      .where(eq(application.id, input.applicationId))
      .limit(1);

    if (!existing[0] || existing[0].companyId !== membership.companyId) {
      return { success: false, error: "Application not found." };
    }

    const pendingOffers = await db
      .select({ id: offer.id })
      .from(offer)
      .where(
        and(
          eq(offer.applicationId, input.applicationId),
          eq(offer.status, "pending"),
        ),
      );
    if (pendingOffers.length > 0) {
      return {
        success: false,
        error: "A pending offer already exists for this applicant.",
      };
    }

    await db.transaction(async (tx) => {
      await tx.insert(offer).values({
        applicationId: input.applicationId,
        version: 1,
        annualCtc: input.annualCtc,
        currency: "INR",
        status: "pending",
        notes: input.notes || null,
        createdBy: user.id,
      });

      await tx
        .update(application)
        .set({ status: "offered", updatedAt: new Date() })
        .where(eq(application.id, input.applicationId));
    });

    invalidateTags(
      CACHE_TAGS.offers,
      CACHE_TAGS.applications,
      CACHE_TAGS.recruiterDashboard,
      CACHE_TAGS.studentDashboard,
      CACHE_TAGS.adminDashboard,
      CACHE_TAGS.superAdminOverview,
      CACHE_TAGS.analytics,
    );
    revalidatePath("/dashboard/recruiter/applicants");
    revalidatePath("/dashboard/recruiter");
    revalidatePath("/dashboard/student/applications");
    revalidatePath("/dashboard/admin/students");
    return { success: true };
  } catch (error) {
    console.error("Issue offer error:", error);
    return { success: false, error: "Failed to issue offer." };
  }
}
