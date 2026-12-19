import { connection } from "next/server";
import { computeStudentRoadmapAction } from "@/actions/roadmap.actions";
import { LearningRoadmapClient } from "@/components/student/learning-roadmap-client";
import { PageHeader } from "@/components/layout/page-header";

export const instant = false;

export default async function StudentRoadmapPage() {
  await connection();
  const initialData = await computeStudentRoadmapAction({
    learningBudgetHours: 40,
    dailyLearningHours: 2.5,
    mode: "job_count",
  });

  if (!initialData) {
    return (
      <div className="max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12">
        <div className="p-10 border rounded-2xl border-dashed text-center">
          <h2 className="text-xl font-bold">Student Profile Required</h2>
          <p className="text-muted-foreground mt-2 text-sm">
            Complete your academic profile before generating a learning roadmap.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto w-full flex flex-col gap-6 px-4 sm:px-6 lg:px-8 pb-12">
      <PageHeader
        eyebrow="Eligibility Optimization"
        title="Learning Roadmap"
        description="Finds the minimum combination of skills to unlock the maximum number of open jobs within your learning budget, prerequisites, and deadlines."
      />

      <LearningRoadmapClient initialData={initialData} />
    </div>
  );
}
