import { connection } from "next/server";
import Link from "next/link";
import { Plus, Users, Layers, AlertCircle } from "lucide-react";

import { getRecruiterJobs } from "@/actions/recruiter.actions";
import { SubmitApprovalButton } from "@/components/recruiter/submit-approval-button";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { PageHeader } from "@/components/layout/page-header";
import { cn } from "cn";

export const instant = false;

export default async function RecruiterJobsPage() {
  await connection();
  const jobs = await getRecruiterJobs();

  return (
    <div className="max-w-5xl mx-auto w-full flex flex-col gap-7 pb-12">
      <PageHeader
        eyebrow="Recruitment"
        title="My Job Postings"
        description="Track College TPO approval status, applicants, and multi-round hiring pipelines."
        actions={
          <Link
            href="/dashboard/recruiter/jobs/new"
            className={cn(buttonVariants({ size: "sm" }), "gap-1.5 rounded-lg")}
          >
            <Plus className="size-4" /> Post New Job
          </Link>
        }
      />

      {jobs.length === 0 ? (
        <div className="rounded-2xl border border-dashed bg-muted/20 p-12 text-center text-sm text-muted-foreground">
          No jobs created yet. Click &ldquo;Post New Job&rdquo; to publish your first opening.
        </div>
      ) : (
        <div className="space-y-4">
          {jobs.map((j) => (
            <Card key={j.id} className="surface-elevated rounded-2xl overflow-hidden">
              <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4">
                <div>
                  <CardTitle className="text-xl">{j.title}</CardTitle>
                  <CardDescription className="text-xs mt-1">
                    CTC: {j.ctc ? `₹${Number(j.ctc).toLocaleString()}` : "TBD"} ·
                    Deadline: {new Date(j.deadline).toLocaleDateString()}
                  </CardDescription>
                </div>
                <Badge
                  variant={
                    j.status === "published"
                      ? "default"
                      : j.status === "rejected"
                        ? "destructive"
                        : "secondary"
                  }
                  className="w-fit capitalize px-3 py-1 rounded-full"
                >
                  {j.status.replaceAll("_", " ")}
                </Badge>
              </CardHeader>
              <Separator />
              <CardContent className="pt-4 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-5 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <Users className="size-4 text-primary" />
                      <strong className="text-foreground">{j.applicantCount}</strong>{" "}
                      Applicants
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Layers className="size-4 text-primary" />
                      <strong className="text-foreground">{j.rounds.length}</strong>{" "}
                      Rounds
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {j.status === "draft" && (
                      <SubmitApprovalButton jobId={j.id} />
                    )}
                    <Link
                      href={`/dashboard/recruiter/applicants?jobId=${j.id}`}
                      className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                    >
                      View Applicants
                    </Link>
                  </div>
                </div>

                {j.status === "rejected" && j.rejectionReason && (
                  <Alert variant="destructive">
                    <AlertCircle className="size-4" />
                    <AlertTitle>TPO Rejection Reason</AlertTitle>
                    <AlertDescription>{j.rejectionReason}</AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
