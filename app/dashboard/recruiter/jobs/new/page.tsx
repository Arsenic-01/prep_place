import { connection } from "next/server";
import { getJobFormMasterData } from "@/actions/recruiter.actions";
import { NewJobForm } from "@/components/recruiter/new-job-form";

export const instant = false;

export default async function RecruiterNewJobPage() {
  await connection();
  const { branches, skills } = await getJobFormMasterData();

  return (
    <div className="max-w-4xl mx-auto w-full flex flex-col gap-8 pb-12">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Post a New Job</h1>
        <p className="mt-2 text-muted-foreground">
          Define eligibility criteria, required skills, and interview rounds.
          Submitted jobs are reviewed by the College TPO before going live.
        </p>
      </div>

      <NewJobForm branches={branches} skills={skills} />
    </div>
  );
}
