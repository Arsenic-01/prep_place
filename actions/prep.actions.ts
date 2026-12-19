"use server";

import { cacheLife, cacheTag, revalidatePath } from "next/cache";
import { and, asc, desc, eq, gt, gte } from "drizzle-orm";

import { db } from "@/db";
import {
  application,
  company,
  eligibilityRules,
  interview,
  job,
  jobSkill,
  learningResource,
  placementDrive,
  prepInteraction,
  project,
  skill,
  studentResume,
  studentSkill,
} from "@/utils/drizzle/schema";
import { requireStudentContext } from "@/lib/auth";
import {
  searchYouTubeLecturesRealtime,
  type YouTubeVideoResult,
} from "@/lib/youtube-search";
import {
  evaluateSemanticJobMatch,
  type SemanticJobMatch,
} from "@/lib/semantic-match";
import {
  predictShortlistProbabilityLocal,
  type ShortlistPrediction,
} from "@/lib/shortlist-model";
import { CACHE_TAGS, invalidateTags } from "@/lib/cache-tags";

async function fetchYouTubeLecturesCached(
  topic: string,
  intent: "full course tutorial" | "interview preparation",
) {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.prep);
  const videos = await searchYouTubeLecturesRealtime(topic, intent, 6);
  // Throw on empty/timed-out results so Next.js NEVER caches a failed response
  if (videos.length === 0) {
    throw new Error("YOUTUBE_EMPTY_RESULT");
  }
  return videos;
}

async function getYouTubeLecturesSafe(
  topic: string,
  intent: "full course tutorial" | "interview preparation",
): Promise<YouTubeVideoResult[]> {
  try {
    return await fetchYouTubeLecturesCached(topic, intent);
  } catch {
    return [];
  }
}

export type PrepSkillGap = {
  skillName: string;
  isMandatory: boolean;
  currentProficiency: number;
  requiredProficiency: number;
  jobTitles: string[];
  failedRoundBoost: boolean;
};

export type PersonalizedJobFeedItem = {
  jobId: number;
  title: string;
  companyName: string;
  ctc: string | null;
  deadline: Date;
  match: SemanticJobMatch;
  prediction: ShortlistPrediction;
  studyPriorityAction: string;
};

export async function recordPrepInteractionAction(input: {
  videoId: string;
  videoTitle: string;
  videoUrl: string;
  channel?: string;
  topic: string;
  status: "watched" | "helpful" | "cleared_round";
}) {
  const { student: studentRecord } = await requireStudentContext();
  if (!studentRecord) return { success: false, error: "Profile not found." };

  try {
    await db
      .insert(prepInteraction)
      .values({
        studentId: studentRecord.id,
        videoId: input.videoId,
        videoTitle: input.videoTitle,
        videoUrl: input.videoUrl,
        channel: input.channel || null,
        topic: input.topic,
        status: input.status,
      })
      .onConflictDoUpdate({
        target: [prepInteraction.studentId, prepInteraction.videoId],
        set: {
          status: input.status,
          updatedAt: new Date(),
        },
      });

    invalidateTags(CACHE_TAGS.prep, CACHE_TAGS.analytics);
    revalidatePath("/dashboard/student/prep");
    return { success: true };
  } catch (err) {
    console.error("recordPrepInteractionAction error:", err);
    return {
      success: false,
      error:
        "Run drizzle/001_prep_and_dbms_features.sql in Supabase first to save feedback.",
    };
  }
}

export async function searchLiveYouTubeAction(
  topic: string,
  intent: "full course tutorial" | "interview preparation" = "full course tutorial",
): Promise<{ success: boolean; videos: YouTubeVideoResult[]; error?: string }> {
  await requireStudentContext();
  const clean = topic.trim();
  if (!clean || clean.length < 2) {
    return { success: false, videos: [], error: "Enter at least 2 characters." };
  }

  try {
    const videos = await getYouTubeLecturesSafe(clean, intent);
    if (videos.length === 0) {
      return {
        success: false,
        videos: [],
        error: "Could not load live YouTube results right now. Try again shortly.",
      };
    }
    return { success: true, videos };
  } catch (err) {
    console.error("searchLiveYouTubeAction error:", err);
    return {
      success: false,
      videos: [],
      error: "Failed to fetch live YouTube lectures.",
    };
  }
}

async function fetchStudentPrepHubDataCached(
  studentId: number,
  studentRecord: NonNullable<Awaited<ReturnType<typeof requireStudentContext>>["student"]>,
) {
  "use cache";
  cacheLife("minutes");
  cacheTag(
    CACHE_TAGS.prep,
    CACHE_TAGS.studentData(studentId),
    CACHE_TAGS.students,
    CACHE_TAGS.jobs,
    CACHE_TAGS.skills,
    CACHE_TAGS.drives,
    CACHE_TAGS.interviews,
  );

  const [sSkills, studentProjects, latestResumes, activeJobsRaw] =
    await Promise.all([
      db
        .select({
          skillId: studentSkill.skillId,
          skillName: skill.name,
          proficiency: studentSkill.proficiency,
        })
        .from(studentSkill)
        .innerJoin(skill, eq(studentSkill.skillId, skill.id))
        .where(eq(studentSkill.studentId, studentRecord.id)),
      db
        .select({
          title: project.title,
          description: project.description,
        })
        .from(project)
        .where(eq(project.studentId, studentRecord.id)),
      db
        .select({ ocrRawText: studentResume.ocrRawText })
        .from(studentResume)
        .where(eq(studentResume.studentId, studentRecord.id))
        .orderBy(desc(studentResume.uploadedAt))
        .limit(1),
      db
        .select({
          id: job.id,
          title: job.title,
          ctc: job.ctc,
          deadline: job.deadline,
          companyName: company.name,
        })
        .from(job)
        .innerJoin(company, eq(job.companyId, company.id))
        .where(and(eq(job.status, "published"), gt(job.deadline, new Date()))),
    ]);

  const [
    activeJobSkills,
    rulesRows,
    dbResources,
    upcomingDrives,
    failedInterviews,
  ] = await Promise.all([
    db
      .select({
        jobId: job.id,
        jobTitle: job.title,
        companyName: company.name,
        skillId: jobSkill.skillId,
        skillName: skill.name,
        isMandatory: jobSkill.isMandatory,
        minimumProficiency: jobSkill.minimumProficiency,
      })
      .from(job)
      .innerJoin(company, eq(job.companyId, company.id))
      .innerJoin(jobSkill, eq(job.id, jobSkill.jobId))
      .innerJoin(skill, eq(jobSkill.skillId, skill.id))
      .where(and(eq(job.status, "published"), gt(job.deadline, new Date()))),
    db.select().from(eligibilityRules),
    db
      .select({
        id: learningResource.id,
        title: learningResource.title,
        resourceType: learningResource.resourceType,
        url: learningResource.url,
        difficulty: learningResource.difficulty,
        estimatedHours: learningResource.estimatedHours,
        skillName: skill.name,
      })
      .from(learningResource)
      .innerJoin(skill, eq(learningResource.skillId, skill.id))
      .catch(() => []),
    db
      .select({
        id: placementDrive.id,
        title: placementDrive.title,
        driveDate: placementDrive.driveDate,
        companyName: company.name,
        jobId: placementDrive.jobId,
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
      .limit(5),
    db
      .select({ jobId: application.jobId })
      .from(interview)
      .innerJoin(application, eq(interview.applicationId, application.id))
      .where(
        and(
          eq(application.studentId, studentRecord.id),
          eq(interview.result, "fail"),
        ),
      ),
  ]);

  // Safely fetch saved prep interactions (in case migration SQL hasn't been executed yet)
  let savedInteractions: Record<string, "watched" | "helpful" | "cleared_round"> = {};
  try {
    const rows = await db
      .select({
        videoId: prepInteraction.videoId,
        status: prepInteraction.status,
      })
      .from(prepInteraction)
      .where(eq(prepInteraction.studentId, studentRecord.id));
    for (const r of rows) {
      if (
        r.status === "watched" ||
        r.status === "helpful" ||
        r.status === "cleared_round"
      ) {
        savedInteractions[r.videoId] = r.status;
      }
    }
  } catch {
    savedInteractions = {};
  }

  const resumeText = latestResumes[0]?.ocrRawText ?? null;
  const rulesByJob = new Map(rulesRows.map((r) => [r.jobId, r]));
  const failedJobIds = new Set(failedInterviews.map((f) => f.jobId));

  // Build Personalized Job-by-Job Feed with semantic evidence + shortlist probability
  const jobPrepFeed: PersonalizedJobFeedItem[] = [];
  const gapMap = new Map<string, PrepSkillGap>();

  for (const j of activeJobsRaw) {
    const reqSkills = activeJobSkills
      .filter((s) => s.jobId === j.id)
      .map((s) => ({
        skillId: s.skillId,
        skillName: s.skillName,
        isMandatory: s.isMandatory,
        minimumProficiency: s.minimumProficiency,
      }));

    const match = evaluateSemanticJobMatch({
      studentSkills: sSkills,
      projects: studentProjects,
      resumeText,
      requiredSkills: reqSkills,
    });

    const rule = rulesByJob.get(j.id) ?? null;
    const prediction = predictShortlistProbabilityLocal({
      cgpa: studentRecord.cgpa ? Number(studentRecord.cgpa) : null,
      tenthPct: studentRecord.tenthPct ? Number(studentRecord.tenthPct) : null,
      twelfthPct: studentRecord.twelfthPct ? Number(studentRecord.twelfthPct) : null,
      backlogs: studentRecord.backlogs,
      projectCount: studentProjects.length,
      hasResume: Boolean(resumeText),
      minCgpa: rule?.minCgpa ? Number(rule.minCgpa) : null,
      minTenthPct: rule?.minTenthPct ? Number(rule.minTenthPct) : null,
      minTwelfthPct: rule?.minTwelfthPct ? Number(rule.minTwelfthPct) : null,
      maxBacklogs: rule?.maxBacklogs ?? null,
      mandatoryCoveragePct: match.mandatoryCoverage,
      preferredCoveragePct: match.preferredCoverage,
    });

    const topMissing = [
      ...match.missingMandatory.map((m) => `${m.skillName} (required)`),
      ...match.weakSkills.map((w) => `${w.skillName} (L${w.currentProficiency}→L${w.requiredProficiency})`),
      ...match.missingPreferred.map((p) => `${p.skillName} (preferred)`),
    ];

    const studyPriorityAction =
      topMissing.length > 0
        ? `Prioritize: ${topMissing.slice(0, 3).join(", ")}`
        : "Profile covers all listed requirements. Focus on OA & mock interviews.";

    jobPrepFeed.push({
      jobId: j.id,
      title: j.title,
      companyName: j.companyName,
      ctc: j.ctc,
      deadline: j.deadline,
      match,
      prediction,
      studyPriorityAction,
    });

    // Collect aggregated skill gaps for global prep chips
    const allGaps = [
      ...match.missingMandatory,
      ...match.weakSkills,
      ...match.missingPreferred,
    ];
    for (const g of allGaps) {
      const key = g.skillName.toLowerCase();
      const jobLabel = `${j.title} (${j.companyName})`;
      const isFailedBoost = failedJobIds.has(j.id);
      if (!gapMap.has(key)) {
        gapMap.set(key, {
          skillName: g.skillName,
          isMandatory: g.isMandatory,
          currentProficiency: g.currentProficiency,
          requiredProficiency: g.requiredProficiency,
          jobTitles: [jobLabel],
          failedRoundBoost: isFailedBoost,
        });
      } else {
        const existing = gapMap.get(key)!;
        existing.isMandatory = existing.isMandatory || g.isMandatory;
        existing.failedRoundBoost = existing.failedRoundBoost || isFailedBoost;
        existing.requiredProficiency = Math.max(
          existing.requiredProficiency,
          g.requiredProficiency,
        );
        if (!existing.jobTitles.includes(jobLabel)) {
          existing.jobTitles.push(jobLabel);
        }
      }
    }
  }

  const skillGaps = Array.from(gapMap.values()).sort(
    (a, b) =>
      Number(b.failedRoundBoost) - Number(a.failedRoundBoost) ||
      Number(b.isMandatory) - Number(a.isMandatory) ||
      b.requiredProficiency -
        b.currentProficiency -
        (a.requiredProficiency - a.currentProficiency),
  );

  // Order personalized feed: jobs with actionable gaps & decent odds first
  jobPrepFeed.sort(
    (a, b) =>
      b.match.missingMandatory.length - a.match.missingMandatory.length ||
      b.prediction.probability - a.prediction.probability,
  );

  const defaultTopic =
    skillGaps[0]?.skillName ?? "Data Structures and Algorithms";

  return {
    skillCount: sSkills.length,
    skillGaps,
    jobPrepFeed,
    defaultTopic,
    savedInteractions,
    dbResources,
    upcomingDrives,
    openJobCount: activeJobsRaw.length,
  };
}

export async function getStudentPrepHubData() {
  const { student: studentRecord } = await requireStudentContext();
  if (!studentRecord) return null;

  // Fetch cached DB prep data first, then fetch YouTube independently so a
  // transient YouTube timeout can NEVER poison the DB cache entry.
  const baseData = await fetchStudentPrepHubDataCached(
    studentRecord.id,
    studentRecord,
  );
  const initialVideos = await getYouTubeLecturesSafe(
    baseData.defaultTopic,
    "full course tutorial",
  );

  return {
    ...baseData,
    initialVideos,
  };
}
