import { connection } from "next/server";
import Link from "next/link";
import { Briefcase, Clock, CheckCircle2, Users, Plus, ChevronRight } from "lucide-react";

import { getRecruiterDashboardData } from "@/actions/recruiter.actions";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { PageHeader } from "@/components/layout/page-header";
import { StatCard } from "@/components/layout/stat-card";
import { cn } from "cn";

export const instant = false;

export default async function RecruiterOverviewPage() {
  await connection();
  const data = await getRecruiterDashboardData();

  if (!data) {
    return (
      <div className="p-10 border rounded-2xl border-dashed text-center">
        <h2 className="text-xl font-bold">Company Not Linked</h2>
        <p className="text-muted-foreground mt-2 text-sm">
          Contact the TPO Admin to link your account to a company.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-7 pb-12">
      <PageHeader
        eyebrow="Recruiter Portal"
        title={data.membership.companyName}
        description="Publish roles with strict eligibility rules, shortlist students for OA, and manage interview rounds."
        actions={
          <Link
            href="/dashboard/recruiter/jobs/new"
            className={cn(buttonVariants({ size: "sm" }), "gap-1.5 rounded-lg")}
          >
            <Plus className="size-4" /> Post a Job
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Jobs"
          value={data.metrics.totalJobs}
          hint="Created by your team"
          icon={Briefcase}
          tone="primary"
        />
        <StatCard
          title="Published (Approved)"
          value={data.metrics.publishedJobs}
          hint="Live to students"
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          title="Pending TPO Approval"
          value={data.metrics.pendingApproval}
          hint="Awaiting review"
          icon={Clock}
          tone="amber"
        />
        <StatCard
          title="Total Applicants"
          value={data.metrics.totalApplicants}
          hint="Across all roles"
          icon={Users}
          tone="violet"
        />
      </div>

      {/* HIRING FUNNEL BREAKDOWN */}
      <Card className="surface-elevated rounded-2xl">
        <CardHeader>
          <CardTitle className="text-lg">Hiring Funnel Snapshot</CardTitle>
          <CardDescription>
            Distribution of all {data.metrics.totalApplicants} applicant(s) across hiring stages
          </CardDescription>
        </CardHeader>
        <Separator />
        <CardContent className="pt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Submitted", count: data.funnel.submitted },
            { label: "Shortlisted / Review", count: data.funnel.shortlisted },
            { label: "Assessment (OA)", count: data.funnel.assessment },
            { label: "Interviewing", count: data.funnel.interviewing },
            { label: "Offered", count: data.funnel.offered },
            { label: "Hired", count: data.funnel.hired },
            { label: "Rejected / Withdrawn", count: data.funnel.rejected },
          ].map((stage) => {
            const total = Math.max(1, data.metrics.totalApplicants);
            const pct = Math.round((stage.count / total) * 100);
            return (
              <div
                key={stage.label}
                className="rounded-xl border bg-muted/25 p-3.5 space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{stage.label}</span>
                  <span className="font-mono font-bold">
                    {stage.count} ({data.metrics.totalApplicants > 0 ? pct : 0}%)
                  </span>
                </div>
                <Progress value={data.metrics.totalApplicants > 0 ? pct : 0} />
              </div>
            );
          })}
        </CardContent>
      </Card>

      <div className="grid gap-7 lg:grid-cols-2">
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold tracking-tight">Recent Job Postings</h2>
            <Link
              href="/dashboard/recruiter/jobs"
              className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-0.5"
            >
              View all <ChevronRight className="size-3.5" />
            </Link>
          </div>
          <Card className="surface-elevated rounded-2xl overflow-hidden divide-y divide-border/70">
            {data.recentJobs.length > 0 ? (
              data.recentJobs.map((j) => (
                <div
                  key={j.id}
                  className="p-4 flex items-center justify-between gap-4 hover:bg-muted/35 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-sm truncate">{j.title}</p>
                    <p className="text-xs text-muted-foreground">
                      Deadline: {new Date(j.deadline).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge
                    variant={
                      j.status === "published"
                        ? "default"
                        : j.status === "rejected"
                          ? "destructive"
                          : "secondary"
                    }
                    className="capitalize shrink-0"
                  >
                    {j.status.replaceAll("_", " ")}
                  </Badge>
                </div>
              ))
            ) : (
              <p className="p-8 text-sm text-muted-foreground text-center">
                No jobs posted yet.
              </p>
            )}
          </Card>
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold tracking-tight">Recent Applicants</h2>
            <Link
              href="/dashboard/recruiter/applicants"
              className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-0.5"
            >
              Manage all <ChevronRight className="size-3.5" />
            </Link>
          </div>
          <Card className="surface-elevated rounded-2xl overflow-hidden divide-y divide-border/70">
            {data.recentApplicants.length > 0 ? (
              data.recentApplicants.map((a) => (
                <div
                  key={a.id}
                  className="p-4 flex items-center justify-between gap-4 hover:bg-muted/35 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-sm truncate">
                      {a.studentName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {a.jobTitle} · CGPA: {a.cgpa ?? "N/A"}
                    </p>
                  </div>
                  <Badge variant="secondary" className="capitalize shrink-0">
                    {a.status.replaceAll("_", " ")}
                  </Badge>
                </div>
              ))
            ) : (
              <p className="p-8 text-sm text-muted-foreground text-center">
                No applicants yet.
              </p>
            )}
          </Card>
        </section>
      </div>
    </div>
  );
}
