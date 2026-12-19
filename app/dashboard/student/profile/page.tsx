import { connection } from "next/server";
import { desc, eq } from "drizzle-orm";
import { User, ScanText, Code2 } from "lucide-react";

import { getStudentByUserId, requireAuthUser } from "@/lib/auth";
import {
  branch,
  skill,
  studentSkill,
  studentResume,
  project,
  projectSkill,
} from "@/utils/drizzle/schema";
import { ProfileForm } from "@/components/student/profile-form";
import { ResumeOcrCard } from "@/components/student/resume-ocr-card";
import { SkillsProjectsCard } from "@/components/student/skills-projects-card";
import { PageHeader } from "@/components/layout/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { db } from "@/db";

export const instant = false;

export default async function StudentProfilePage() {
  await connection();
  const user = await requireAuthUser();

  const [branches, masterSkills, studentProfile] = await Promise.all([
    db.select().from(branch),
    db.select().from(skill),
    getStudentByUserId(user.id),
  ]);

  if (!studentProfile) {
    return (
      <div className="p-10 border rounded-2xl border-dashed text-center">
        <h2 className="text-xl font-bold">Profile Not Linked</h2>
        <p className="text-muted-foreground mt-2 text-sm">
          Your account has not been mapped to a student record. Please contact
          the placement cell.
        </p>
      </div>
    );
  }

  const [sSkills, resumes, projectsRaw] = await Promise.all([
    db
      .select({
        skillId: studentSkill.skillId,
        skillName: skill.name,
        proficiency: studentSkill.proficiency,
        source: studentSkill.source,
      })
      .from(studentSkill)
      .innerJoin(skill, eq(studentSkill.skillId, skill.id))
      .where(eq(studentSkill.studentId, studentProfile.id)),
    db
      .select()
      .from(studentResume)
      .where(eq(studentResume.studentId, studentProfile.id))
      .orderBy(desc(studentResume.uploadedAt))
      .limit(1),
    db
      .select({
        id: project.id,
        title: project.title,
        description: project.description,
        skillName: skill.name,
      })
      .from(project)
      .leftJoin(projectSkill, eq(project.id, projectSkill.projectId))
      .leftJoin(skill, eq(projectSkill.skillId, skill.id))
      .where(eq(project.studentId, studentProfile.id)),
  ]);

  const projectMap = new Map<
    number,
    { id: number; title: string; description: string | null; skills: string[] }
  >();
  for (const row of projectsRaw) {
    if (!projectMap.has(row.id)) {
      projectMap.set(row.id, {
        id: row.id,
        title: row.title,
        description: row.description,
        skills: [],
      });
    }
    if (row.skillName) {
      projectMap.get(row.id)!.skills.push(row.skillName);
    }
  }

  const projectsList = Array.from(projectMap.values());

  return (
    <div className="max-w-5xl mx-auto w-full flex flex-col gap-6 pb-12">
      <PageHeader
        eyebrow="Student Profile"
        title={studentProfile.name}
        description="Update your academic details, upload a resume to extract skills and projects, or manage them manually."
        actions={
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="rounded-full px-3 py-1">
              {sSkills.length} Skills
            </Badge>
            <Badge variant="secondary" className="rounded-full px-3 py-1">
              {projectsList.length} Projects
            </Badge>
          </div>
        }
      />

      <Tabs defaultValue="ocr" className="w-full">
        <TabsList className="w-full sm:w-fit flex-wrap h-auto">
          <TabsTrigger value="ocr" className="flex-none px-4">
            <ScanText className="size-4" />
            Resume OCR
          </TabsTrigger>
          <TabsTrigger value="skills" className="flex-none px-4">
            <Code2 className="size-4" />
            Skills &amp; Projects
          </TabsTrigger>
          <TabsTrigger value="academics" className="flex-none px-4">
            <User className="size-4" />
            Academic Details
          </TabsTrigger>
        </TabsList>

        <TabsContent value="ocr">
          <ResumeOcrCard
            masterSkills={masterSkills}
            latestResume={resumes[0] ?? null}
          />
        </TabsContent>

        <TabsContent value="skills">
          <SkillsProjectsCard
            studentSkills={sSkills}
            projects={projectsList}
            masterSkills={masterSkills}
          />
        </TabsContent>

        <TabsContent value="academics">
          <ProfileForm student={studentProfile} branches={branches} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
