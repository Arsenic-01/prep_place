"use server";

import { cacheLife, cacheTag } from "next/cache";
import { eq, and, gt, desc, asc, gte } from "drizzle-orm";
import {
  student,
  application,
  interview,
  job,
  eligibilityRules,
  jobBranch,
  jobSkill,
  skill,
  studentSkill,
  studentResume,
  project,
  company,
  interviewRound,
  placementDrive,
  offer,
} from "@/utils/drizzle/schema";
import { db } from "@/db";
import { evaluateJobEligibility } from "@/lib/eligibility";
import { getActivePlacementPolicy } from "@/lib/policy";
import { getStudentByUserId } from "@/lib/auth";
import { CACHE_TAGS } from "@/lib/cache-tags";

export async function getStudentDashboardData(userId: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(
    CACHE_TAGS.studentDashboard,
    CACHE_TAGS.studentByUser(userId),
    CACHE_TAGS.students,
    CACHE_TAGS.jobs,
    CACHE_TAGS.applications,
    CACHE_TAGS.interviews,
    CACHE_TAGS.offers,
    CACHE_TAGS.drives,
    CACHE_TAGS.skills,
    CACHE_TAGS.policy,
  );

  const studentRecord = await getStudentByUserId(userId);

  if (!studentRecord) return null;
  const sId = studentRecord.id;

  const [
    skills,
    projects,
    resumes,
    recentApps,
    acceptedOffers,
    upcomingInts,
    allPublishedJobs,
    upcomingDrives,
    policyInfo,
  ] = await Promise.all([
    db.select().from(studentSkill).where(eq(studentSkill.studentId, sId)),
    db.select().from(project).where(eq(project.studentId, sId)),
    db.select().from(studentResume).where(eq(studentResume.studentId, sId)),
    db
      .select({
        id: application.id,
        jobId: application.jobId,
        status: application.status,
        updatedAt: application.updatedAt,
        jobTitle: job.title,
        companyName: company.name,
        ctc: job.ctc,
      })
      .from(application)
      .innerJoin(job, eq(application.jobId, job.id))
      .innerJoin(company, eq(job.companyId, company.id))
      .where(eq(application.studentId, sId))
      .orderBy(desc(application.updatedAt)),
    db
      .select({
        annualCtc: offer.annualCtc,
      })
      .from(offer)
      .innerJoin(application, eq(offer.applicationId, application.id))
      .where(
        and(eq(application.studentId, sId), eq(offer.status, "accepted")),
      ),
    db
      .select({
        id: interview.id,
        scheduledAt: interview.scheduledAt,
        mode: interview.interviewMode,
        meetingUrl: interview.meetingUrl,
        roundName: interviewRound.name,
        roundNumber: interviewRound.roundNumber,
        jobTitle: job.title,
        companyName: company.name,
      })
      .from(interview)
      .innerJoin(application, eq(interview.applicationId, application.id))
      .innerJoin(job, eq(application.jobId, job.id))
      .innerJoin(company, eq(job.companyId, company.id))
      .innerJoin(
        interviewRound,
        eq(interview.interviewRoundId, interviewRound.id),
      )
      .where(
        and(
          eq(application.studentId, sId),
          eq(interview.status, "scheduled"),
          gte(interview.scheduledAt, new Date()),
        ),
      )
      .orderBy(asc(interview.scheduledAt))
      .limit(3),
    db
      .select({
        id: job.id,
        title: job.title,
        ctc: job.ctc,
        deadline: job.deadline,
        companyName: company.name,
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
      .where(and(eq(job.status, "published"), gt(job.deadline, new Date()))),
    db
      .select({
        id: placementDrive.id,
        title: placementDrive.title,
        driveDate: placementDrive.driveDate,
        venue: placementDrive.venue,
        driveMode: placementDrive.driveMode,
        jobId: placementDrive.jobId,
        companyName: company.name,
      })
      .from(placementDrive)
      .innerJoin(company, eq(placementDrive.companyId, company.id))
      .where(
        and(
          eq(placementDrive.status, "upcoming"),
          gte(placementDrive.driveDate, new Date()),
        ),
      )
      .orderBy(asc(placementDrive.driveDate))
      .limit(4),
    getActivePlacementPolicy(),
  ]);

  const checklist = [
    {
      label: "Basic Academic Info",
      completed: true,
      href: "/dashboard/student/profile",
    },
    {
      label: "CGPA Recorded",
      completed: !!studentRecord.cgpa,
      href: "/dashboard/student/profile",
    },
    {
      label: "10th & 12th Percentages",
      completed: !!(studentRecord.tenthPct && studentRecord.twelfthPct),
      href: "/dashboard/student/profile",
    },
    {
      label: "Upload Resume (OCR)",
      completed: resumes.length >= 1,
      href: "/dashboard/student/profile",
    },
    {
      label: "Add at least 3 Skills",
      completed: skills.length >= 3,
      href: "/dashboard/student/profile",
    },
    {
      label: "Add at least 1 Project",
      completed: projects.length >= 1,
      href: "/dashboard/student/profile",
    },
  ];

  const profileCompletion = Math.round(
    (checklist.filter((c) => c.completed).length / checklist.length) * 100,
  );

  type GroupedJob = {
    id: number;
    title: string;
    ctc: string | null;
    deadline: Date;
    companyName: string;
    rules: typeof eligibilityRules.$inferSelect | null;
    allowedBranches: number[];
    requiredSkills: {
      skillId: number;
      skillName: string;
      isMandatory: boolean;
      minimumProficiency: number;
    }[];
  };

  const uniqueJobs = new Map<number, GroupedJob>();
  for (const row of allPublishedJobs) {
    if (!uniqueJobs.has(row.id)) {
      uniqueJobs.set(row.id, {
        id: row.id,
        title: row.title,
        ctc: row.ctc,
        deadline: row.deadline,
        companyName: row.companyName,
        rules: row.rules,
        allowedBranches: [],
        requiredSkills: [],
      });
    }
    const entry = uniqueJobs.get(row.id)!;
    if (row.branchId && !entry.allowedBranches.includes(row.branchId)) {
      entry.allowedBranches.push(row.branchId);
    }
    if (
      row.reqSkillId &&
      row.reqSkillName &&
      !entry.requiredSkills.some((s) => s.skillId === row.reqSkillId)
    ) {
      entry.requiredSkills.push({
        skillId: row.reqSkillId,
        skillName: row.reqSkillName,
        isMandatory: row.reqSkillMandatory ?? false,
        minimumProficiency: row.reqSkillMinProf ?? 1,
      });
    }
  }

  const appliedJobIds = new Set(recentApps.map((a) => a.jobId));
  const activeApplicationsCount = recentApps.filter(
    (a) => !["hired", "rejected", "withdrawn"].includes(a.status),
  ).length;
  const placedApp = recentApps.find((a) => a.status === "hired") ?? null;

  // Determine student's highest accepted package (CTC in INR)
  const offerCtcs = acceptedOffers
    .map((o) => Number(o.annualCtc))
    .filter((n) => Number.isFinite(n) && n > 0);
  const hiredJobCtcs = recentApps
    .filter((a) => a.status === "hired" && a.ctc)
    .map((a) => Number(a.ctc))
    .filter((n) => Number.isFinite(n) && n > 0);
  const allAcceptedCtcs = [...offerCtcs, ...hiredJobCtcs];
  const acceptedPackageCtc =
    allAcceptedCtcs.length > 0 ? Math.max(...allAcceptedCtcs) : null;

  const eligibilityProfile = {
    ...studentRecord,
    acceptedPackageCtc,
    acceptedOfferCount: Math.max(
      acceptedOffers.length,
      recentApps.filter((a) => a.status === "hired").length,
    ),
    policy: policyInfo.config,
  };

  const recommendedJobs = [];
  const almostEligibleJobs = [];
  const now = Date.now();

  for (const jobData of uniqueJobs.values()) {
    // Skip jobs the student has already applied to
    if (appliedJobIds.has(jobData.id)) continue;

    const evalResult = evaluateJobEligibility(eligibilityProfile, skills, jobData);
    const isExpiringSoon =
      new Date(jobData.deadline).getTime() - now < 3 * 24 * 60 * 60 * 1000;

    if (evalResult.isEligible) {
      recommendedJobs.push({
        ...jobData,
        isExpiringSoon,
        skillGaps: evalResult.skillGaps,
        packageUpgradeDelta: evalResult.packageUpgradeDelta,
      });
    } else if (evalResult.missingCriteria.length <= 2) {
      almostEligibleJobs.push({
        ...jobData,
        missingCriteria: evalResult.missingCriteria,
        isExpiringSoon,
      });
    }
  }

  const actionsRequired = [];
  if (profileCompletion < 100) {
    actionsRequired.push(
      "Complete your placement profile & resume OCR to unlock more jobs.",
    );
  }
  if (upcomingInts.length > 0) {
    actionsRequired.push(
      `You have ${upcomingInts.length} upcoming interview(s).`,
    );
  }

  // Aggregate top demanded skills across active published jobs vs student's proficiency
  const studentProfMap = new Map(skills.map((s) => [s.skillId, s.proficiency]));
  const demandMap = new Map<
    number,
    { skillId: number; skillName: string; jobCount: number; mandatoryCount: number; maxReq: number; studentLevel: number }
  >();
  for (const jobData of uniqueJobs.values()) {
    for (const req of jobData.requiredSkills) {
      const existing = demandMap.get(req.skillId) ?? {
        skillId: req.skillId,
        skillName: req.skillName,
        jobCount: 0,
        mandatoryCount: 0,
        maxReq: 0,
        studentLevel: studentProfMap.get(req.skillId) ?? 0,
      };
      existing.jobCount++;
      if (req.isMandatory) existing.mandatoryCount++;
      existing.maxReq = Math.max(existing.maxReq, req.minimumProficiency);
      demandMap.set(req.skillId, existing);
    }
  }
  const topDemandedSkills = Array.from(demandMap.values())
    .sort((a, b) => b.mandatoryCount - a.mandatoryCount || b.jobCount - a.jobCount)
    .slice(0, 6);

  return {
    metrics: {
      eligibleJobs: recommendedJobs.length,
      activeApplications: activeApplicationsCount,
      upcomingInterviews: upcomingInts.length,
      profileCompletion,
    },
    placedApp,
    acceptedPackageCtc,
    topDemandedSkills,
    checklist,
    recommendedJobs: recommendedJobs.slice(0, 4),
    almostEligibleJobs: almostEligibleJobs.slice(0, 2),
    recentApps: recentApps.slice(0, 4),
    upcomingInts,
    upcomingDrives,
    actionsRequired,
  };
}
