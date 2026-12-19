import { connection } from "next/server";
import { AlertCircle } from "lucide-react";
import { getAdminJobsForApproval } from "@/actions/admin.actions";
import { JobApprovalActions } from "@/components/admin/job-approval-actions";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { PageHeader } from "@/components/layout/page-header";

export const instant = false;

export default async function AdminJobsPage() {
  await connection();
  const jobs = await getAdminJobsForApproval();

  return (
    <div className="max-w-5xl mx-auto w-full flex flex-col gap-7 pb-12">
      <PageHeader
        eyebrow="TPO Verification Queue"
        title="Jobs & Approvals"
        description="Validate recruiter job postings and eligibility rules before publishing them to eligible students."
      />

      {jobs.length === 0 ? (
        <div className="rounded-2xl border border-dashed bg-muted/20 p-12 text-center text-sm text-muted-foreground">
          No jobs posted yet.
        </div>
      ) : (
        <div className="space-y-4">
          {jobs.map((j) => (
            <Card key={j.id} className="surface-elevated rounded-2xl overflow-hidden">
              <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4">
                <div>
                  <CardTitle className="text-xl">{j.title}</CardTitle>
                  <CardDescription className="text-xs mt-1">
                    {j.companyName} · CTC:{" "}
                    {j.ctc ? `₹${Number(j.ctc).toLocaleString()}` : "TBD"} ·
                    Deadline: {new Date(j.deadline).toLocaleDateString()} ·{" "}
                    {j.applicantCount} Applicant(s)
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
                {j.description && (
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {j.description}
                  </p>
                )}

                {j.rules && (
                  <div className="flex flex-wrap gap-2 text-xs">
                    <Badge variant="outline">
                      Min CGPA: {j.rules.minCgpa ?? "Any"}
                    </Badge>
                    <Badge variant="outline">
                      Min 10th: {j.rules.minTenthPct ? `${j.rules.minTenthPct}%` : "Any"}
                    </Badge>
                    <Badge variant="outline">
                      Min 12th: {j.rules.minTwelfthPct ? `${j.rules.minTwelfthPct}%` : "Any"}
                    </Badge>
                    <Badge variant="outline">
                      Max Backlogs: {j.rules.maxBacklogs ?? "Any"}
                    </Badge>
                  </div>
                )}

                {j.rejectionReason && j.status === "rejected" && (
                  <Alert variant="destructive">
                    <AlertCircle className="size-4" />
                    <AlertTitle>Rejection Reason</AlertTitle>
                    <AlertDescription>{j.rejectionReason}</AlertDescription>
                  </Alert>
                )}

                <JobApprovalActions jobId={j.id} currentStatus={j.status} />
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
