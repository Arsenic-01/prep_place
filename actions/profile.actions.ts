"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";

import {
  student,
  studentSkill,
  studentResume,
  skill,
  project,
  projectSkill,
} from "@/utils/drizzle/schema";
import { db } from "@/db";
import { requireStudentContext } from "@/lib/auth";
import { CACHE_TAGS, invalidateTags } from "@/lib/cache-tags";

export async function updateStudentProfile(formData: FormData) {
  const { student: studentRecord } = await requireStudentContext();
  if (!studentRecord) {
    return { success: false, error: "Student profile not found." };
  }

  const name = formData.get("name") as string;
  const branchId = parseInt(formData.get("branchId") as string, 10);
  const graduationYear = parseInt(formData.get("graduationYear") as string, 10);

  const cgpaRaw = (formData.get("cgpa") as string | null)?.trim() || "";
  const cgpa = cgpaRaw ? cgpaRaw : null;

  const tenthRaw = (formData.get("tenthPct") as string | null)?.trim() || "";
  const tenthPct = tenthRaw ? tenthRaw : null;

  const twelfthRaw = (formData.get("twelfthPct") as string | null)?.trim() || "";
  const twelfthPct = twelfthRaw ? twelfthRaw : null;

  const backlogs = parseInt(formData.get("backlogs") as string, 10) || 0;

  if (!name?.trim() || Number.isNaN(branchId) || Number.isNaN(graduationYear)) {
    return { success: false, error: "Invalid profile fields." };
  }
  if (graduationYear < 2020 || graduationYear > 2035) {
    return { success: false, error: "Graduation year must be between 2020 and 2035." };
  }
  if (backlogs < 0) {
    return { success: false, error: "Backlogs cannot be negative." };
  }
  if (cgpa !== null && (Number.isNaN(Number(cgpa)) || Number(cgpa) < 0 || Number(cgpa) > 10)) {
    return { success: false, error: "CGPA must be between 0 and 10." };
  }
  if (tenthPct !== null && (Number.isNaN(Number(tenthPct)) || Number(tenthPct) < 0 || Number(tenthPct) > 100)) {
    return { success: false, error: "10th percentage must be between 0 and 100." };
  }
  if (twelfthPct !== null && (Number.isNaN(Number(twelfthPct)) || Number(twelfthPct) < 0 || Number(twelfthPct) > 100)) {
    return { success: false, error: "12th percentage must be between 0 and 100." };
  }

  try {
    await db
      .update(student)
      .set({
        name,
        branchId,
        graduationYear,
        cgpa,
        tenthPct,
        twelfthPct,
        backlogs,
      })
      .where(eq(student.id, studentRecord.id));

    if (studentRecord.userId) {
      invalidateTags(CACHE_TAGS.studentByUser(studentRecord.userId));
    }
    invalidateTags(
      CACHE_TAGS.students,
      CACHE_TAGS.studentData(studentRecord.id),
      CACHE_TAGS.studentDashboard,
      CACHE_TAGS.analytics,
      CACHE_TAGS.prep,
    );
    revalidatePath("/dashboard/student/profile");
    revalidatePath("/dashboard/student");

    return { success: true };
  } catch (error) {
    console.error("Failed to update profile:", error);
    return { success: false, error: "Failed to update profile." };
  }
}

export async function saveResumeOcrAndSkills(input: {
  fileName: string;
  fileType: "pdf" | "image";
  ocrRawText: string;
  detectedSkills: { name: string; category?: string; proficiency: number }[];
  detectedProjects?: { title: string; description: string; skills: string[] }[];
}) {
  const { student: studentRecord } = await requireStudentContext();
  if (!studentRecord) {
    return { success: false, error: "Student profile not found." };
  }

  try {
    // Mark previous resumes as non-primary
    await db
      .update(studentResume)
      .set({ isPrimary: false })
      .where(eq(studentResume.studentId, studentRecord.id));

    // Insert new resume record with OCR text
    await db.insert(studentResume).values({
      studentId: studentRecord.id,
      fileName: input.fileName,
      fileUrl: `local-ocr://${encodeURIComponent(input.fileName)}`,
      fileType: input.fileType,
      ocrRawText: input.ocrRawText,
      ocrStatus: "completed",
      isPrimary: true,
    });

    // Helper to resolve or create a skill row
    const allSkills = await db.select().from(skill);
    const skillByLower = new Map(
      allSkills.map((s) => [s.name.trim().toLowerCase(), s]),
    );

    const resolveSkill = async (rawName: string, category = "Extracted") => {
      const cleanName = rawName.trim();
      if (!cleanName) return null;
      const key = cleanName.toLowerCase();
      let matched = skillByLower.get(key);
      if (!matched) {
        const [inserted] = await db
          .insert(skill)
          .values({ name: cleanName, category })
          .onConflictDoNothing()
          .returning();
        if (inserted) {
          matched = inserted;
          skillByLower.set(key, inserted);
        } else {
          const fallback = await db
            .select()
            .from(skill)
            .where(eq(skill.name, cleanName))
            .limit(1);
          matched = fallback[0];
          if (matched) skillByLower.set(key, matched);
        }
      }
      return matched ?? null;
    };

    const existingStudentSkills = await db
      .select()
      .from(studentSkill)
      .where(eq(studentSkill.studentId, studentRecord.id));
    const existingSkillSet = new Set(existingStudentSkills.map((s) => s.skillId));

    let addedCount = 0;
    for (const item of input.detectedSkills) {
      const matched = await resolveSkill(item.name, item.category || "Extracted");
      if (matched && !existingSkillSet.has(matched.id)) {
        await db.insert(studentSkill).values({
          studentId: studentRecord.id,
          skillId: matched.id,
          proficiency: Math.min(5, Math.max(1, item.proficiency || 3)),
          source: "ocr",
        });
        existingSkillSet.add(matched.id);
        addedCount++;
      }
    }

    // Insert detected projects (deduplicating by title) + link project_skill M:N
    let addedProjectsCount = 0;
    const incomingProjects = input.detectedProjects ?? [];
    if (incomingProjects.length > 0) {
      const existingProjects = await db
        .select({ title: project.title })
        .from(project)
        .where(eq(project.studentId, studentRecord.id));
      const existingTitleSet = new Set(
        existingProjects.map((p) => p.title.trim().toLowerCase()),
      );

      for (const proj of incomingProjects) {
        const cleanTitle = proj.title.trim();
        if (!cleanTitle || existingTitleSet.has(cleanTitle.toLowerCase())) {
          continue;
        }

        const [createdProj] = await db
          .insert(project)
          .values({
            studentId: studentRecord.id,
            title: cleanTitle,
            description: proj.description.trim() || null,
          })
          .returning();

        if (createdProj) {
          existingTitleSet.add(cleanTitle.toLowerCase());
          addedProjectsCount++;

          const linkedIds = new Set<number>();
          for (const skillName of proj.skills) {
            const matchedSkill = await resolveSkill(skillName, "Project");
            if (matchedSkill && !linkedIds.has(matchedSkill.id)) {
              linkedIds.add(matchedSkill.id);
            }
          }

          if (linkedIds.size > 0) {
            await db
              .insert(projectSkill)
              .values(
                Array.from(linkedIds).map((skillId) => ({
                  projectId: createdProj.id,
                  skillId,
                })),
              )
              .onConflictDoNothing();
          }
        }
      }
    }

    invalidateTags(
      CACHE_TAGS.students,
      CACHE_TAGS.skills,
      CACHE_TAGS.studentData(studentRecord.id),
      CACHE_TAGS.studentDashboard,
      CACHE_TAGS.analytics,
      CACHE_TAGS.prep,
    );
    revalidatePath("/dashboard/student/profile");
    revalidatePath("/dashboard/student");
    revalidatePath("/dashboard/student/jobs");

    return { success: true, addedCount, addedProjectsCount };
  } catch (error) {
    console.error("Failed to save resume OCR:", error);
    return { success: false, error: "Failed to save resume OCR data." };
  }
}

export async function addManualStudentSkill(input: {
  skillName: string;
  proficiency: number;
  category?: string;
}) {
  const { student: studentRecord } = await requireStudentContext();
  if (!studentRecord) {
    return { success: false, error: "Student profile not found." };
  }

  const cleanName = input.skillName.trim();
  if (!cleanName) {
    return { success: false, error: "Skill name is required." };
  }

  try {
    const allSkills = await db.select().from(skill);
    let targetSkill = allSkills.find(
      (s) => s.name.toLowerCase() === cleanName.toLowerCase(),
    );

    if (!targetSkill) {
      const [created] = await db
        .insert(skill)
        .values({
          name: cleanName,
          category: input.category?.trim() || "General",
        })
        .returning();
      targetSkill = created;
    }

    await db
      .insert(studentSkill)
      .values({
        studentId: studentRecord.id,
        skillId: targetSkill.id,
        proficiency: Math.min(5, Math.max(1, input.proficiency)),
        source: "manual",
      })
      .onConflictDoUpdate({
        target: [studentSkill.studentId, studentSkill.skillId],
        set: {
          proficiency: Math.min(5, Math.max(1, input.proficiency)),
          source: "manual",
        },
      });

    invalidateTags(
      CACHE_TAGS.skills,
      CACHE_TAGS.studentData(studentRecord.id),
      CACHE_TAGS.studentDashboard,
      CACHE_TAGS.analytics,
      CACHE_TAGS.prep,
    );
    revalidatePath("/dashboard/student/profile");
    revalidatePath("/dashboard/student");
    revalidatePath("/dashboard/student/jobs");

    return { success: true };
  } catch (error) {
    console.error("Failed to add skill:", error);
    return { success: false, error: "Failed to add skill." };
  }
}

export async function removeStudentSkill(skillId: number) {
  const { student: studentRecord } = await requireStudentContext();
  if (!studentRecord) {
    return { success: false, error: "Student profile not found." };
  }

  try {
    await db
      .delete(studentSkill)
      .where(
        and(
          eq(studentSkill.studentId, studentRecord.id),
          eq(studentSkill.skillId, skillId),
        ),
      );

    invalidateTags(
      CACHE_TAGS.skills,
      CACHE_TAGS.studentData(studentRecord.id),
      CACHE_TAGS.studentDashboard,
      CACHE_TAGS.analytics,
      CACHE_TAGS.prep,
    );
    revalidatePath("/dashboard/student/profile");
    revalidatePath("/dashboard/student");
    revalidatePath("/dashboard/student/jobs");

    return { success: true };
  } catch (error) {
    console.error("Failed to remove skill:", error);
    return { success: false, error: "Failed to remove skill." };
  }
}

export async function addStudentProject(input: {
  title: string;
  description: string;
  skillIds: number[];
}) {
  const { student: studentRecord } = await requireStudentContext();
  if (!studentRecord) {
    return { success: false, error: "Student profile not found." };
  }

  if (!input.title.trim()) {
    return { success: false, error: "Project title is required." };
  }

  try {
    const [created] = await db
      .insert(project)
      .values({
        studentId: studentRecord.id,
        title: input.title.trim(),
        description: input.description.trim() || null,
      })
      .returning();

    if (created && input.skillIds.length > 0) {
      await db.insert(projectSkill).values(
        input.skillIds.map((skillId) => ({
          projectId: created.id,
          skillId,
        })),
      );
    }

    invalidateTags(
      CACHE_TAGS.studentData(studentRecord.id),
      CACHE_TAGS.studentDashboard,
      CACHE_TAGS.prep,
    );
    revalidatePath("/dashboard/student/profile");
    revalidatePath("/dashboard/student");

    return { success: true };
  } catch (error) {
    console.error("Failed to add project:", error);
    return { success: false, error: "Failed to add project." };
  }
}

export async function deleteStudentProject(projectId: number) {
  const { student: studentRecord } = await requireStudentContext();
  if (!studentRecord) {
    return { success: false, error: "Student profile not found." };
  }

  try {
    await db
      .delete(project)
      .where(
        and(
          eq(project.id, projectId),
          eq(project.studentId, studentRecord.id),
        ),
      );

    invalidateTags(
      CACHE_TAGS.studentData(studentRecord.id),
      CACHE_TAGS.studentDashboard,
      CACHE_TAGS.prep,
    );
    revalidatePath("/dashboard/student/profile");
    revalidatePath("/dashboard/student");

    return { success: true };
  } catch (error) {
    console.error("Failed to delete project:", error);
    return { success: false, error: "Failed to delete project." };
  }
}
