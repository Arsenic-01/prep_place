import { connection } from "next/server";
import Link from "next/link";
import {
  Users,
  Building2,
  Briefcase,
  Clock,
  FileText,
  Award,
  ArrowRight,
} from "lucide-react";

import { getAdminDashboardData } from "@/actions/admin.actions";
import { PolicyEditorCard } from "@/components/admin/policy-editor-card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { PageHeader } from "@/components/layout/page-header";
import { StatCard } from "@/components/layout/stat-card";
import { cn } from "cn";

export const instant = false;

export default async function AdminOverviewPage() {
  await connection();
  const data = await getAdminDashboardData();

  return (
    <div className="flex flex-col gap-7 pb-12">
      <PageHeader
        eyebrow="Placement Cell"
        title="TPO Admin Dashboard"
        description="Review job postings, check student applications, and manage partner companies and drives."
        actions={
          <>
            <Link
              href="/dashboard/admin/students"
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              Student Roster
            </Link>
            <Link
              href="/dashboard/admin/jobs"
              className={cn(buttonVariants({ size: "sm" }), "gap-1.5")}
            >
              Review Jobs <ArrowRight className="size-3.5" />
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Total Students"
          value={data.metrics.totalStudents}
          icon={Users}
          tone="primary"
        />
        <StatCard
          title="Partner Companies"
          value={data.metrics.totalCompanies}
          icon={Building2}
          tone="sky"
        />
        <StatCard
          title="Published Jobs"
          value={data.metrics.publishedJobs}
          icon={Briefcase}
          tone="emerald"
        />
        <StatCard
          title="Pending Job Approvals"
          value={data.metrics.pendingApprovals}
          hint="Needs TPO verification"
          icon={Clock}
          tone="amber"
        />
        <StatCard
          title="Total Applications"
          value={data.metrics.totalApplications}
          icon={FileText}
          tone="violet"
        />
        <StatCard
          title="Offers Extended"
          value={data.metrics.totalOffers}
          icon={Award}
          tone="emerald"
        />
      </div>

      {/* DB-DRIVEN PLACEMENT POLICY */}
      <PolicyEditorCard
        policyName={data.activePolicy.name}
        initialMultiplier={data.activePolicy.config.minCtcMultiplier}
        initialMaxOffers={data.activePolicy.config.maxAcceptedOffers}
        initialAllowSame={data.activePolicy.config.allowSameCtcUpgrade}
      />

      {/* COLLEGE PLACEMENT PIPELINE */}
      <Card className="surface-elevated rounded-2xl">
        <CardHeader>
          <CardTitle className="text-lg">College Placement Pipeline</CardTitle>
          <CardDescription>
            Unique students progressing from registration to accepted placement
          </CardDescription>
        </CardHeader>
        <Separator />
        <CardContent className="pt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { label: "Registered", count: data.pipeline.students },
            { label: "Applied", count: data.pipeline.applied },
            { label: "Shortlisted / OA+", count: data.pipeline.shortlisted },
            { label: "Received Offer", count: data.pipeline.offered },
            { label: "Placed (Hired)", count: data.pipeline.placed },
          ].map((stage) => {
            const base = Math.max(1, data.pipeline.students);
            const pct = Math.round((stage.count / base) * 100);
            return (
              <div
                key={stage.label}
                className="rounded-xl border bg-muted/25 p-3.5 space-y-2"
              >
                <p className="text-xs text-muted-foreground">{stage.label}</p>
                <p className="text-2xl font-bold tabular-nums">
                  {stage.count}
                  <span className="text-xs font-normal text-muted-foreground ml-1.5">
                    ({pct}%)
                  </span>
                </p>
                <Progress value={pct} />
              </div>
            );
          })}
        </CardContent>
      </Card>

      <div className="grid gap-7 lg:grid-cols-2">
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold tracking-tight">
              Pending Job Approvals ({data.pendingJobs.length})
            </h2>
            <Link
              href="/dashboard/admin/jobs"
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              Review All Jobs
            </Link>
          </div>

          <Card className="surface-elevated rounded-2xl overflow-hidden divide-y divide-border/70">
            {data.pendingJobs.length > 0 ? (
              data.pendingJobs.map((j) => (
                <div
                  key={j.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-muted/35 transition-colors"
                >
                  <div>
                    <p className="font-semibold text-sm">{j.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {j.companyName} · Deadline:{" "}
                      {new Date(j.deadline).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">Pending Approval</Badge>
                    <Link
                      href="/dashboard/admin/jobs"
                      className={cn(buttonVariants({ size: "sm" }))}
                    >
                      Review
                    </Link>
                  </div>
                </div>
              ))
            ) : (
              <p className="p-8 text-sm text-muted-foreground text-center">
                All job postings have been reviewed.
              </p>
            )}
          </Card>
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold tracking-tight">
              Recent Review Log (job_review)
            </h2>
            <Link
              href="/dashboard/admin/analytics"
              className="text-xs font-semibold text-primary hover:underline"
            >
              Analytics &rarr;
            </Link>
          </div>

          <Card className="surface-elevated rounded-2xl overflow-hidden divide-y divide-border/70">
            {data.recentReviews.length > 0 ? (
              data.recentReviews.map((r) => (
                <div
                  key={r.id}
                  className="p-4 flex items-start justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-sm truncate">
                      {r.jobTitle}{" "}
                      <span className="text-muted-foreground font-normal">
                        ({r.companyName})
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {new Date(r.reviewedAt).toLocaleString()}
                      {r.comments ? ` · ${r.comments}` : ""}
                    </p>
                  </div>
                  <Badge
                    variant={
                      r.decision === "approved"
                        ? "default"
                        : r.decision === "rejected"
                          ? "destructive"
                          : "secondary"
                    }
                    className="capitalize shrink-0"
                  >
                    {r.decision.replaceAll("_", " ")}
                  </Badge>
                </div>
              ))
            ) : (
              <p className="p-8 text-sm text-muted-foreground text-center">
                No job reviews logged yet.
              </p>
            )}
          </Card>
        </section>
      </div>
    </div>
  );
}
