"use server";

import { cacheLife, cacheTag, revalidatePath } from "next/cache";
import { desc, eq } from "drizzle-orm";

import { db } from "@/db";
import {
  company,
  interviewExperience,
  student,
} from "@/utils/drizzle/schema";
import { requireAuthUser, requireStudentContext } from "@/lib/auth";
import { CACHE_TAGS, invalidateTags } from "@/lib/cache-tags";

async function fetchInterviewExperiencesCached(companyIdFilter?: number) {
  "use cache";
  cacheLife("minutes");
  cacheTag(CACHE_TAGS.experiences, CACHE_TAGS.companies, CACHE_TAGS.students);

  const companies = await db.select().from(company);
  let experiences: {
    id: number;
    companyId: number;
    companyName: string;
    roleTitle: string;
    roundType: string;
    difficulty: string;
    questions: string;
    tips: string | null;
    authorName: string;
    createdAt: Date;
  }[] = [];
  let migrationRequired = false;

  try {
    const query = db
      .select({
        id: interviewExperience.id,
        companyId: interviewExperience.companyId,
        companyName: company.name,
        roleTitle: interviewExperience.roleTitle,
        roundType: interviewExperience.roundType,
        difficulty: interviewExperience.difficulty,
        questions: interviewExperience.questions,
        tips: interviewExperience.tips,
        authorName: student.name,
        createdAt: interviewExperience.createdAt,
      })
      .from(interviewExperience)
      .innerJoin(company, eq(interviewExperience.companyId, company.id))
      .leftJoin(student, eq(interviewExperience.studentId, student.id))
      .orderBy(desc(interviewExperience.createdAt));

    const rows = companyIdFilter
      ? await query.where(eq(interviewExperience.companyId, companyIdFilter))
      : await query;

    experiences = rows.map((r) => ({
      ...r,
      authorName: r.authorName ?? "Anonymous",
    }));
  } catch {
    migrationRequired = true;
  }

  return { companies, experiences, migrationRequired };
}

export async function getInterviewExperiences(companyIdFilter?: number) {
  await requireAuthUser();
  return fetchInterviewExperiencesCached(companyIdFilter);
}

export async function submitInterviewExperienceAction(input: {
  companyId: number;
  roleTitle: string;
  roundType: "online_test" | "technical" | "hr" | "group_discussion" | "other";
  difficulty: "easy" | "medium" | "hard";
  questions: string;
  tips?: string;
}) {
  const { student: studentRecord } = await requireStudentContext();
  if (!input.companyId || !input.roleTitle.trim() || !input.questions.trim()) {
    return {
      success: false,
      error: "Company, role title, and questions are required.",
    };
  }

  try {
    await db.insert(interviewExperience).values({
      companyId: input.companyId,
      studentId: studentRecord?.id ?? null,
      roleTitle: input.roleTitle.trim(),
      roundType: input.roundType,
      difficulty: input.difficulty,
      questions: input.questions.trim(),
      tips: input.tips?.trim() || null,
    });

    invalidateTags(CACHE_TAGS.experiences, CACHE_TAGS.superAdminOverview);
    revalidatePath("/dashboard/student/experiences");
    revalidatePath("/dashboard/superadmin/data");
    return { success: true };
  } catch (err) {
    console.error("submitInterviewExperienceAction error:", err);
    return {
      success: false,
      error:
        "Run drizzle/002_superadmin_and_enhancements.sql in Supabase first.",
    };
  }
}
