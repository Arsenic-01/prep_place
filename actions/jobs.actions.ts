"use server";

import { cacheLife, cacheTag, revalidatePath } from "next/cache";
import { and, asc, desc, eq, inArray } from "drizzle-orm";

import { db } from "@/db";
import {
  application,
  applicationStatusHistory,
  branch,
  company,
  eligibilityRules,
  interview,
  interviewRound,
  job,
  jobBranch,
  jobSkill,
  learningResource,
  offer,
  project,
  skill,
  studentResume,
  studentSkill,
} from "@/utils/drizzle/schema";
import { requireStudentContext } from "@/lib/auth";
import { evaluateJobEligibility } from "@/lib/eligibility";
import { evaluateSemanticJobMatch } from "@/lib/semantic-match";
import { getActivePlacementPolicy } from "@/lib/policy";
import { CACHE_TAGS, invalidateTags } from "@/lib/cache-tags";

async function getStudentAcceptedPackageCtc(
  studentId: number,
): Promise<number | null> {
  const [acceptedOffers, hiredJobs] = await Promise.all([
    db
      .select({ annualCtc: offer.annualCtc })
      .from(offer)
      .innerJoin(application, eq(offer.applicationId, application.id))
      .where(
        and(eq(application.studentId, studentId), eq(offer.status, "accepted")),
      ),
    db
      .select({ ctc: job.ctc })
      .from(application)
      .innerJoin(job, eq(application.jobId, job.id))
      .where(
        and(eq(application.studentId, studentId), eq(application.status, "hired")),
      ),
  ]);

  const values = [
    ...acceptedOffers.map((o) => Number(o.annualCtc)),
    ...hiredJobs.map((j) => Number(j.ctc)),
  ].filter((n) => Number.isFinite(n) && n > 0);

  return values.length > 0 ? Math.max(...values) : null;
}

async function fetchStudentJobsCatalogCached(
  studentId: number,
  studentRecord: NonNullable<Awaited<ReturnType<typeof requireStudentContext>>["student"]>,
) {
  "use cache";
  cacheLife("minutes");
  cacheTag(
    CACHE_TAGS.jobs,
    CACHE_TAGS.companies,
    CACHE_TAGS.branches,
    CACHE_TAGS.skills,
    CACHE_TAGS.students,
    CACHE_TAGS.studentData(studentId),
    CACHE_TAGS.applications,
    CACHE_TAGS.offers,
    CACHE_TAGS.policy,
  );

  const [sSkills, sProjects, myApps, jobsRaw, allBranches, acceptedPackageCtc, policyInfo] =
    await Promise.all([
    db
      .select()
      .from(studentSkill)
      .where(eq(studentSkill.studentId, studentId)),
    db
      .select({ id: project.id, title: project.title, description: project.description })
      .from(project)
      .where(eq(project.studentId, studentId)),
    db
      .select()
      .from(application)
      .where(eq(application.studentId, studentId)),
    db
      .select({
        id: job.id,
        title: job.title,
        description: job.description,
        ctc: job.ctc,
        deadline: job.deadline,
        publishedAt: job.publishedAt,
        companyName: company.name,
        companyIndustry: company.industry,
        rules: eligibilityRules,
        branchId: jobBranch.branchId,
        reqSkillId: jobSkill.skillId,
        reqSkillName: skill.name,
        reqSkillMandatory: jobSkill.isMandatory,
        reqSkillMinProf: jobSkill.minimumProficiency,
      })
      .from(job)
      .innerJoin(company, eq(job.companyId, company.id))
      .leftJoin(eligibilityRules, eq(job.id, eligibilityRules.jobId))
      .leftJoin(jobBranch, eq(job.id, jobBranch.jobId))
      .leftJoin(jobSkill, eq(job.id, jobSkill.jobId))
      .leftJoin(skill, eq(jobSkill.skillId, skill.id))
      .where(eq(job.status, "published"))
      .orderBy(desc(job.publishedAt)),
    db.select().from(branch),
    getStudentAcceptedPackageCtc(studentId),
    getActivePlacementPolicy(),
  ]);

  const branchNameMap = new Map(allBranches.map((b) => [b.id, b.name]));
  const appByJobId = new Map(myApps.map((a) => [a.jobId, a]));

  type GroupedJob = {
    id: number;
    title: string;
    description: string | null;
    ctc: string | null;
    deadline: Date;
    companyName: string;
    companyIndustry: string | null;
    rules: typeof eligibilityRules.$inferSelect | null;
    allowedBranches: number[];
    allowedBranchNames: string[];
    requiredSkills: {
      skillId: number;
      skillName: string;
      isMandatory: boolean;
      minimumProficiency: number;
    }[];
  };

  const grouped = new Map<number, GroupedJob>();
  for (const row of jobsRaw) {
    if (!grouped.has(row.id)) {
      grouped.set(row.id, {
        id: row.id,
        title: row.title,
        description: row.description,
        ctc: row.ctc,
        deadline: row.deadline,
        companyName: row.companyName,
        companyIndustry: row.companyIndustry,
        rules: row.rules,
        allowedBranches: [],
        allowedBranchNames: [],
        requiredSkills: [],
      });
    }
    const g = grouped.get(row.id)!;
    if (row.branchId && !g.allowedBranches.includes(row.branchId)) {
      g.allowedBranches.push(row.branchId);
      const bName = branchNameMap.get(row.branchId);
      if (bName) g.allowedBranchNames.push(bName);
    }
    if (
      row.reqSkillId &&
      row.reqSkillName &&
      !g.requiredSkills.some((s) => s.skillId === row.reqSkillId)
    ) {
      g.requiredSkills.push({
        skillId: row.reqSkillId,
        skillName: row.reqSkillName,
        isMandatory: row.reqSkillMandatory ?? false,
        minimumProficiency: row.reqSkillMinProf ?? 1,
      });
    }
  }

  const hiredCount = myApps.filter((a) => a.status === "hired").length;
  const branchNameById = new Map(allBranches.map((b) => [b.id, b.name]));
  const projectText = sProjects
    .map((p) => `${p.title} ${p.description ?? ""}`)
    .join(" ")
    .toLowerCase();

  return Array.from(grouped.values()).map((j) => {
    const existingApp = appByJobId.get(j.id) ?? null;
    const relevantProjectSkillsPct =
      j.requiredSkills.length > 0 && sProjects.length > 0
        ? j.requiredSkills.filter((req) =>
            projectText.includes(req.skillName.toLowerCase()),
          ).length / j.requiredSkills.length
        : 0;
    const eligibility = evaluateJobEligibility(
      {
        ...studentRecord,
        acceptedPackageCtc,
        acceptedOfferCount: hiredCount,
        policy: policyInfo.config,
        existingApplicationStatus: existingApp?.status ?? null,
        projectCount: sProjects.length,
        relevantProjectSkillsPct,
      },
      sSkills,
      {
        ...j,
        deadline: j.deadline,
        allowedBranchNames: j.allowedBranches
          .map((bid) => branchNameById.get(bid))
          .filter((x): x is string => Boolean(x)),
      },
    );
    const isExpired = new Date(j.deadline).getTime() < Date.now();
    return {
      ...j,
      eligibility,
      application: existingApp,
      isExpired,
      acceptedPackageCtc,
    };
  });
}

export async function getStudentJobsCatalog() {
  const { student: studentRecord } = await requireStudentContext();
  if (!studentRecord) return null;
  return fetchStudentJobsCatalogCached(studentRecord.id, studentRecord);
}

async function fetchStudentJobDetailCached(
  jobId: number,
  studentId: number,
  studentRecord: NonNullable<Awaited<ReturnType<typeof requireStudentContext>>["student"]>,
) {
  "use cache";
  cacheLife("minutes");
  cacheTag(
    CACHE_TAGS.job(jobId),
    CACHE_TAGS.jobs,
    CACHE_TAGS.companies,
    CACHE_TAGS.branches,
    CACHE_TAGS.skills,
    CACHE_TAGS.students,
    CACHE_TAGS.studentData(studentId),
    CACHE_TAGS.applications,
    CACHE_TAGS.offers,
    CACHE_TAGS.policy,
  );

  // Fire ALL job + student queries in a single parallel batch (eliminates sequential waterfall!)
  const [
    jobRow,
    rulesRows,
    jobBranches,
    jobSkills,
    sSkills,
    studentProjects,
    latestResumes,
    rounds,
    existingApps,
    acceptedPackageCtc,
    policyInfo,
  ] = await Promise.all([
    db
      .select({
        id: job.id,
        title: job.title,
        description: job.description,
        ctc: job.ctc,
        deadline: job.deadline,
        status: job.status,
        companyName: company.name,
        companyWebsite: company.website,
        companyIndustry: company.industry,
        companyDescription: company.description,
      })
      .from(job)
      .innerJoin(company, eq(job.companyId, company.id))
      .where(and(eq(job.id, jobId), eq(job.status, "published")))
      .limit(1),
    db
      .select()
      .from(eligibilityRules)
      .where(eq(eligibilityRules.jobId, jobId)),
    db
      .select({ branchId: jobBranch.branchId, branchName: branch.name })
      .from(jobBranch)
      .innerJoin(branch, eq(jobBranch.branchId, branch.id))
      .where(eq(jobBranch.jobId, jobId)),
    db
      .select({
        skillId: jobSkill.skillId,
        skillName: skill.name,
        isMandatory: jobSkill.isMandatory,
        minimumProficiency: jobSkill.minimumProficiency,
      })
      .from(jobSkill)
      .innerJoin(skill, eq(jobSkill.skillId, skill.id))
      .where(eq(jobSkill.jobId, jobId)),
    db
      .select({
        skillId: studentSkill.skillId,
        skillName: skill.name,
        proficiency: studentSkill.proficiency,
      })
      .from(studentSkill)
      .innerJoin(skill, eq(studentSkill.skillId, skill.id))
      .where(eq(studentSkill.studentId, studentId)),
    db
      .select({ title: project.title, description: project.description })
      .from(project)
      .where(eq(project.studentId, studentId)),
    db
      .select({ ocrRawText: studentResume.ocrRawText })
      .from(studentResume)
      .where(eq(studentResume.studentId, studentId))
      .orderBy(desc(studentResume.uploadedAt))
      .limit(1),
    db
      .select()
      .from(interviewRound)
      .where(eq(interviewRound.jobId, jobId))
      .orderBy(asc(interviewRound.roundNumber)),
    db
      .select()
      .from(application)
      .where(
        and(
          eq(application.studentId, studentId),
          eq(application.jobId, jobId),
        ),
      ),
    getStudentAcceptedPackageCtc(studentId),
    getActivePlacementPolicy(),
  ]);

  if (!jobRow[0]) return null;

  const semanticMatch = evaluateSemanticJobMatch({
    studentSkills: sSkills,
    projects: studentProjects,
    resumeText: latestResumes[0]?.ocrRawText ?? null,
    requiredSkills: jobSkills,
  });

  const projectTextDetail = studentProjects
    .map((p) => `${p.title} ${p.description ?? ""}`)
    .join(" ")
    .toLowerCase();
  const relProjPctDetail =
    jobSkills.length > 0 && studentProjects.length > 0
      ? jobSkills.filter((req) =>
          projectTextDetail.includes(req.skillName.toLowerCase()),
        ).length / jobSkills.length
      : 0;

  const eligibility = evaluateJobEligibility(
    {
      ...studentRecord,
      acceptedPackageCtc,
      policy: policyInfo.config,
      existingApplicationStatus: existingApps[0]?.status ?? null,
      projectCount: studentProjects.length,
      relevantProjectSkillsPct: relProjPctDetail,
    },
    sSkills,
    {
      ctc: jobRow[0].ctc,
      deadline: jobRow[0].deadline,
      allowedBranches: jobBranches.map((b) => b.branchId),
      allowedBranchNames: jobBranches.map((b) => b.branchName),
      rules: rulesRows[0] ?? null,
      requiredSkills: jobSkills,
    },
  );

  // Fetch learning resources for any skill gaps (or all job skills if no gaps)
  const targetSkillIds =
    eligibility.skillGaps.length > 0
      ? eligibility.skillGaps.map((g) => g.skillId)
      : jobSkills.map((s) => s.skillId);

  const resources =
    targetSkillIds.length > 0
      ? await db
          .select({
            id: learningResource.id,
            skillId: learningResource.skillId,
            skillName: skill.name,
            title: learningResource.title,
            resourceType: learningResource.resourceType,
            url: learningResource.url,
            difficulty: learningResource.difficulty,
            estimatedHours: learningResource.estimatedHours,
          })
          .from(learningResource)
          .innerJoin(skill, eq(learningResource.skillId, skill.id))
          .where(inArray(learningResource.skillId, targetSkillIds))
      : [];

  return {
    job: jobRow[0],
    rules: rulesRows[0] ?? null,
    allowedBranches: jobBranches,
    requiredSkills: jobSkills,
    eligibility,
    semanticMatch,
    studentStats: {
      cgpa: studentRecord.cgpa ? Number(studentRecord.cgpa) : null,
      tenthPct: studentRecord.tenthPct ? Number(studentRecord.tenthPct) : null,
      twelfthPct: studentRecord.twelfthPct ? Number(studentRecord.twelfthPct) : null,
      backlogs: studentRecord.backlogs,
      projectCount: studentProjects.length,
      hasResume: Boolean(latestResumes[0]?.ocrRawText),
    },
    prepResources: resources,
    rounds,
    application: existingApps[0] ?? null,
    isExpired: new Date(jobRow[0].deadline).getTime() < Date.now(),
  };
}

export async function getStudentJobDetail(jobId: number) {
  const { student: studentRecord } = await requireStudentContext();
  if (!studentRecord) return null;
  return fetchStudentJobDetailCached(jobId, studentRecord.id, studentRecord);
}

export async function applyToJob(jobId: number) {
  const { user, student: studentRecord } = await requireStudentContext();
  if (!studentRecord) {
    return { success: false, error: "Complete your student profile first." };
  }

  const detail = await getStudentJobDetail(jobId);
  if (!detail) {
    return { success: false, error: "Job not found or not published." };
  }
  if (detail.isExpired) {
    return { success: false, error: "Application deadline has passed." };
  }
  if (detail.application) {
    return { success: false, error: "You have already applied to this job." };
  }
  if (!detail.eligibility.isEligible) {
    return {
      success: false,
      error: `Not eligible: ${detail.eligibility.missingCriteria.join(", ")}`,
    };
  }

  try {
    await db.insert(application).values({
      studentId: studentRecord.id,
      jobId,
      status: "submitted",
    });

    invalidateTags(
      CACHE_TAGS.applications,
      CACHE_TAGS.studentDashboard,
      CACHE_TAGS.studentData(studentRecord.id),
      CACHE_TAGS.recruiterDashboard,
      CACHE_TAGS.adminDashboard,
      CACHE_TAGS.superAdminOverview,
      CACHE_TAGS.analytics,
    );
    revalidatePath("/dashboard/student");
    revalidatePath("/dashboard/student/jobs");
    revalidatePath(`/dashboard/student/jobs/${jobId}`);
    revalidatePath("/dashboard/student/applications");
    revalidatePath("/dashboard/recruiter/applicants");
    revalidatePath("/dashboard/admin/students");

    return { success: true };
  } catch (error) {
    console.error("Apply error:", error);
    return { success: false, error: "Failed to submit application." };
  }
}

async function fetchStudentApplicationsCached(studentId: number) {
  "use cache";
  cacheLife("minutes");
  cacheTag(
    CACHE_TAGS.studentData(studentId),
    CACHE_TAGS.applications,
    CACHE_TAGS.interviews,
    CACHE_TAGS.offers,
    CACHE_TAGS.jobs,
    CACHE_TAGS.companies,
  );

  const apps = await db
    .select({
      id: application.id,
      jobId: application.jobId,
      status: application.status,
      appliedAt: application.appliedAt,
      updatedAt: application.updatedAt,
      jobTitle: job.title,
      ctc: job.ctc,
      companyName: company.name,
    })
    .from(application)
    .innerJoin(job, eq(application.jobId, job.id))
    .innerJoin(company, eq(job.companyId, company.id))
    .where(eq(application.studentId, studentId))
    .orderBy(desc(application.updatedAt));

  if (apps.length === 0) return [];

  const appIds = apps.map((a) => a.id);
  const jobIds = Array.from(new Set(apps.map((a) => a.jobId)));

  const [rounds, interviews, offers, history] = await Promise.all([
    db
      .select()
      .from(interviewRound)
      .where(inArray(interviewRound.jobId, jobIds))
      .orderBy(asc(interviewRound.roundNumber)),
    db
      .select()
      .from(interview)
      .where(inArray(interview.applicationId, appIds)),
    db.select().from(offer).where(inArray(offer.applicationId, appIds)),
    db
      .select()
      .from(applicationStatusHistory)
      .where(inArray(applicationStatusHistory.applicationId, appIds))
      .orderBy(desc(applicationStatusHistory.createdAt)),
  ]);

  return apps.map((app) => {
    const jobRounds = rounds.filter((r) => r.jobId === app.jobId);
    const appInterviews = interviews.filter((i) => i.applicationId === app.id);
    const appOffers = offers.filter((o) => o.applicationId === app.id);
    const appHistory = history.filter((h) => h.applicationId === app.id);

    const roundTimeline = jobRounds.map((r) => {
      const iv = appInterviews.find((i) => i.interviewRoundId === r.id) ?? null;
      return {
        ...r,
        interview: iv,
      };
    });

    return {
      ...app,
      roundTimeline,
      offers: appOffers,
      history: appHistory,
    };
  });
}

export async function getStudentApplications() {
  const { student: studentRecord } = await requireStudentContext();
  if (!studentRecord) return [];
  return fetchStudentApplicationsCached(studentRecord.id);
}

export async function respondToOffer(
  offerId: number,
  decision: "accepted" | "declined",
) {
  const { user, student: studentRecord } = await requireStudentContext();
  if (!studentRecord) return { success: false, error: "Unauthorized" };

  try {
    const offerRow = await db
      .select({
        id: offer.id,
        applicationId: offer.applicationId,
        studentId: application.studentId,
      })
      .from(offer)
      .innerJoin(application, eq(offer.applicationId, application.id))
      .where(eq(offer.id, offerId))
      .limit(1);

    if (!offerRow[0] || offerRow[0].studentId !== studentRecord.id) {
      return { success: false, error: "Offer not found." };
    }

    const newAppStatus = decision === "accepted" ? "hired" : "withdrawn";

    await db.transaction(async (tx) => {
      await tx
        .update(offer)
        .set({ status: decision, respondedAt: new Date(), updatedAt: new Date() })
        .where(eq(offer.id, offerId));

      await tx
        .update(application)
        .set({ status: newAppStatus, updatedAt: new Date() })
        .where(eq(application.id, offerRow[0].applicationId));
    });

    invalidateTags(
      CACHE_TAGS.offers,
      CACHE_TAGS.applications,
      CACHE_TAGS.studentDashboard,
      CACHE_TAGS.studentData(studentRecord.id),
      CACHE_TAGS.recruiterDashboard,
      CACHE_TAGS.adminDashboard,
      CACHE_TAGS.superAdminOverview,
      CACHE_TAGS.analytics,
    );
    revalidatePath("/dashboard/student/applications");
    revalidatePath("/dashboard/student");

    return { success: true };
  } catch (error) {
    console.error("Respond to offer error:", error);
    return { success: false, error: "Failed to respond to offer." };
  }
}
