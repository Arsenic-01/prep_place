import { connection } from "next/server";
import Link from "next/link";
import { Users } from "lucide-react";

import { getRecruiterApplicants } from "@/actions/recruiter.actions";
import { ApplicantRowCard } from "@/components/recruiter/applicant-manager";
import { ExportCsvButton } from "@/components/recruiter/export-csv-button";
import { Button } from "@/components/ui/button";

export const instant = false;

export default async function RecruiterApplicantsPage({
  searchParams,
}: {
  searchParams: Promise<{ jobId?: string }>;
}) {
  await connection();
  const { jobId } = await searchParams;
  const parsedJobId = jobId ? Number(jobId) : undefined;

  const data = await getRecruiterApplicants(
    parsedJobId && Number.isFinite(parsedJobId) ? parsedJobId : undefined,
  );

  if (!data) {
    return (
      <div className="p-8 border rounded-xl border-dashed text-center">
        Company membership required.
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto w-full flex flex-col gap-8 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Applicants &amp; Round Management
          </h1>
          <p className="mt-2 text-muted-foreground">
            Review eligible applicants, shortlist for OA, schedule interviews, and
            update round results.
          </p>
        </div>
        <ExportCsvButton
          filename="applicants-export.csv"
          label="Export Applicants CSV"
          rows={data.applicants.map((a) => ({
            Name: a.studentName,
            Email: a.studentEmail,
            Branch: a.branchName,
            Job: a.jobTitle,
            Status: a.status,
            CGPA: a.cgpa ?? "",
            TenthPct: a.tenthPct ?? "",
            TwelfthPct: a.twelfthPct ?? "",
            Backlogs: a.backlogs,
            Skills: a.skills.map((s) => `${s.skillName}(L${s.proficiency})`).join("; "),
          }))}
        />
      </div>

      {/* JOB FILTER */}
      {data.jobs.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard/recruiter/applicants">
            <Button
              size="sm"
              variant={!parsedJobId ? "default" : "outline"}
            >
              All Jobs
            </Button>
          </Link>
          {data.jobs.map((j) => (
            <Link
              key={j.id}
              href={`/dashboard/recruiter/applicants?jobId=${j.id}`}
            >
              <Button
                size="sm"
                variant={parsedJobId === j.id ? "default" : "outline"}
              >
                {j.title}
              </Button>
            </Link>
          ))}
        </div>
      )}

      {data.applicants.length === 0 ? (
        <div className="rounded-xl border border-dashed p-12 text-center text-muted-foreground">
          <Users className="h-10 w-10 mx-auto mb-3 opacity-40" />
          No applicants found for this selection.
        </div>
      ) : (
        <div className="space-y-4">
          {data.applicants.map((app) => (
            <ApplicantRowCard key={app.id} app={app} />
          ))}
        </div>
      )}
    </div>
  );
}
