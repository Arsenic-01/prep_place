"use server";

import { and, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";

import { db } from "@/db";
import {
  application,
  branch,
  company,
  eligibilityRules,
  job,
  jobBranch,
  jobSkill,
  offer,
  skill,
  skillLearningCost,
  skillPrerequisite,
  studentSkill,
} from "@/utils/drizzle/schema";
import { requireStudentContext } from "@/lib/auth";
import { getActivePlacementPolicy } from "@/lib/policy";
import { CACHE_TAGS } from "@/lib/cache-tags";
import type {
  SkillLearningCostMap,
  SkillPrerequisiteEdge,
} from "@/lib/eligibility";
import {
  optimizeStudentLearningRoadmap,
  type LearningRoadmapResult,
  type OptimizationMode,
  type OptimizerJobInput,
} from "@/lib/learning-optimizer";

async function fetchRoadmapBaseDataCached(studentId: number) {
  "use cache";
  cacheLife("minutes");
  cacheTag(
    CACHE_TAGS.jobs,
    CACHE_TAGS.skills,
    CACHE_TAGS.branches,
    CACHE_TAGS.students,
    CACHE_TAGS.studentData(studentId),
    CACHE_TAGS.applications,
    CACHE_TAGS.offers,
    CACHE_TAGS.policy,
  );

  const [
    sSkills,
    myApps,
    acceptedOffers,
    jobsRaw,
    allBranches,
    policyInfo,
    prereqRows,
    costRows,
  ] = await Promise.all([
    db
      .select({ skillId: studentSkill.skillId, proficiency: studentSkill.proficiency })
      .from(studentSkill)
      .where(eq(studentSkill.studentId, studentId)),
    db
      .select({ jobId: application.jobId, status: application.status })
      .from(application)
      .where(eq(application.studentId, studentId)),
    db
      .select({ annualCtc: offer.annualCtc })
      .from(offer)
      .innerJoin(application, eq(offer.applicationId, application.id))
      .where(and(eq(application.studentId, studentId), eq(offer.status, "accepted"))),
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
      .where(eq(job.status, "published")),
    db.select().from(branch),
    getActivePlacementPolicy(),
    db.select().from(skillPrerequisite).catch(() => []),
    db.select().from(skillLearningCost).catch(() => []),
  ]);

  const skillNameById = new Map<number, string>();
  const branchNameById = new Map(allBranches.map((b) => [b.id, b.name]));

  const grouped = new Map<number, OptimizerJobInput>();
  for (const row of jobsRaw) {
    if (row.reqSkillId && row.reqSkillName) {
      skillNameById.set(row.reqSkillId, row.reqSkillName);
    }
    let entry = grouped.get(row.id);
    if (!entry) {
      entry = {
        id: row.id,
        title: row.title,
        companyName: row.companyName,
        ctc: row.ctc,
        deadline: row.deadline,
        allowedBranches: [],
        allowedBranchNames: [],
        rules: row.rules,
        requiredSkills: [],
      };
      grouped.set(row.id, entry);
    }
    if (row.branchId && !entry.allowedBranches.includes(row.branchId)) {
      entry.allowedBranches.push(row.branchId);
      const bName = branchNameById.get(row.branchId);
      if (bName) entry.allowedBranchNames!.push(bName);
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

  const allSkillsRows = await db.select({ id: skill.id, name: skill.name }).from(skill);
  for (const sk of allSkillsRows) skillNameById.set(sk.id, sk.name);

  const prerequisites: SkillPrerequisiteEdge[] = prereqRows.map((p) => ({
    skillId: p.skillId,
    skillName: skillNameById.get(p.skillId) ?? `Skill #${p.skillId}`,
    prerequisiteSkillId: p.prerequisiteSkillId,
    prerequisiteSkillName:
      skillNameById.get(p.prerequisiteSkillId) ?? `Skill #${p.prerequisiteSkillId}`,
    minRequiredLevel: p.minRequiredLevel,
  }));

  const learningCostsEntries: [string, number][] = costRows.map((c) => [
    `${c.skillId}:${c.fromLevel}:${c.toLevel}`,
    Number(c.estimatedHours),
  ]);

  const hiredIds = new Set(
    myApps.filter((a) => a.status === "hired").map((a) => a.jobId),
  );
  const ctcVals = [
    ...acceptedOffers.map((o) => Number(o.annualCtc)),
    ...Array.from(grouped.values())
      .filter((j) => hiredIds.has(j.id) && j.ctc)
      .map((j) => Number(j.ctc)),
  ].filter((n) => Number.isFinite(n) && n > 0);

  return {
    sSkills,
    jobs: Array.from(grouped.values()).filter((j) => !hiredIds.has(j.id)),
    acceptedPackageCtc: ctcVals.length > 0 ? Math.max(...ctcVals) : null,
    acceptedOfferCount: hiredIds.size,
    policy: policyInfo.config,
    prerequisites,
    learningCostsEntries,
  };
}

export async function computeStudentRoadmapAction(input?: {
  learningBudgetHours?: number;
  dailyLearningHours?: number;
  mode?: OptimizationMode;
}): Promise<LearningRoadmapResult | null> {
  const { student: studentRecord } = await requireStudentContext();
  if (!studentRecord) return null;

  const base = await fetchRoadmapBaseDataCached(studentRecord.id);
  const learningCosts: SkillLearningCostMap = new Map(base.learningCostsEntries);

  const budget = Math.min(200, Math.max(5, Number(input?.learningBudgetHours ?? 40)));
  const daily = Math.min(12, Math.max(0.5, Number(input?.dailyLearningHours ?? 2.5)));
  const mode: OptimizationMode =
    input?.mode === "salary_weighted" ? "salary_weighted" : "job_count";

  return optimizeStudentLearningRoadmap(
    {
      branchId: studentRecord.branchId,
      cgpa: studentRecord.cgpa,
      tenthPct: studentRecord.tenthPct,
      twelfthPct: studentRecord.twelfthPct,
      backlogs: studentRecord.backlogs,
      acceptedPackageCtc: base.acceptedPackageCtc,
      acceptedOfferCount: base.acceptedOfferCount,
      policy: base.policy,
    },
    base.sSkills,
    base.jobs,
    {
      learningBudgetHours: budget,
      dailyLearningHours: daily,
      mode,
      prerequisites: base.prerequisites,
      learningCosts,
    },
  );
}
