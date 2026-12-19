import { connection } from "next/server";
import { BarChart3, Users, Target, Award, BookOpen } from "lucide-react";

import { getAdminAnalyticsData } from "@/actions/admin.actions";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader } from "@/components/layout/page-header";
import { StatCard } from "@/components/layout/stat-card";
import { TrainingOptimizerClient } from "@/components/admin/training-optimizer-client";

export const instant = false;

export default async function AdminAnalyticsPage() {
  await connection();
  const data = await getAdminAnalyticsData();
  const { optimization } = data;

  return (
    <div className="max-w-6xl mx-auto w-full flex flex-col gap-7 pb-12">
      <PageHeader
        eyebrow="Batch Analytics & Optimization"
        title="Placement Analytics & Workshop Planner"
        description="Branch-wise placement metrics, K-Means student skill-gap cohorts, and greedy weighted set-cover workshop recommendations."
      />

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Students Analyzed"
          value={optimization.totalStudents}
          icon={Users}
          tone="primary"
        />
        <StatCard
          title="Published Open Jobs"
          value={optimization.totalOpenJobs}
          icon={Target}
          tone="sky"
        />
        <StatCard
          title="Total Batch Skill Gaps"
          value={optimization.totalSkillGaps}
          hint="Across student-job requirements"
          icon={BarChart3}
          tone="amber"
        />
        <StatCard
          title="Accepted Offers"
          value={data.totalAcceptedOffers}
          icon={Award}
          tone="emerald"
        />
      </div>

      {/* Constraint-Based Training Optimizer (Module 3) */}
      <TrainingOptimizerClient initialResult={data.institutionalOptimization} />

      {/* Workshop Optimizer (Baseline Weighted Set Cover) */}
      <Card className="surface-elevated rounded-2xl">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <BookOpen className="size-4 text-primary" />
            Minimum Workshop Optimizer (Weighted Set Cover)
          </CardTitle>
          <CardDescription>
            Top workshops ranked by how many missing mandatory/preferred skills
            and (student, job) pairs they resolve across the entire batch.
          </CardDescription>
        </CardHeader>
        <Separator />
        <CardContent className="pt-5">
          {optimization.recommendedWorkshops.length > 0 ? (
            <div className="grid gap-3 md:grid-cols-2">
              {optimization.recommendedWorkshops.map((w) => (
                <div
                  key={w.skillName}
                  className="rounded-xl border bg-muted/25 p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="font-mono text-[11px] font-bold text-primary">
                        PRIORITY #{w.rank}
                      </span>
                      <h3 className="font-bold text-base">{w.skillName}</h3>
                    </div>
                    <Badge variant="secondary">+{w.coveragePct}% gaps</Badge>
                  </div>
                  <Progress value={w.coveragePct} />
                  <p className="text-xs text-muted-foreground">
                    Helps <strong>{w.studentsHelped}</strong> student(s) across{" "}
                    <strong>{w.jobPairsUnlocked}</strong> student-job match(es)
                  </p>
                  {w.impactedJobs.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {w.impactedJobs.map((j) => (
                        <Badge key={j} variant="outline" className="text-[10px]">
                          {j}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-6">
              No unresolved skill gaps found across published jobs and student profiles.
            </p>
          )}
        </CardContent>
      </Card>

      {/* K-Means Student Prep Cohorts */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight">
            Student Prep Cohorts (K-Means Clustering)
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Students grouped by similar skill-gap vectors so training sessions
            can target each group directly.
          </p>
        </div>

        {optimization.cohorts.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-3">
            {optimization.cohorts.map((c) => (
              <Card key={c.cohortId} className="surface-elevated rounded-2xl">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold text-primary">
                      COHORT {c.cohortId}
                    </span>
                    <Badge variant="secondary">
                      {c.studentCount} student(s)
                    </Badge>
                  </div>
                  <CardTitle className="text-base">{c.label}</CardTitle>
                </CardHeader>
                <Separator />
                <CardContent className="pt-4 space-y-3">
                  {c.topMissingSkills.length > 0 ? (
                    <div className="space-y-2">
                      {c.topMissingSkills.map((sk) => (
                        <div
                          key={sk.skillName}
                          className="flex items-center justify-between text-xs"
                        >
                          <span className="font-medium">{sk.skillName}</span>
                          <span className="text-muted-foreground font-mono">
                            {sk.affectedStudents}/{c.studentCount} missing · avg gap {sk.avgGap}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-emerald-600 dark:text-emerald-400">
                      All demanded skills covered.
                    </p>
                  )}

                  <div className="pt-2 border-t border-border/60">
                    <p className="text-[11px] text-muted-foreground line-clamp-2">
                      Members: {c.students.slice(0, 6).join(", ")}
                      {c.students.length > 6 ? ` +${c.students.length - 6} more` : ""}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
            Add students and published jobs with required skills to form cohorts.
          </div>
        )}
      </section>

      {/* Branch-Wise Placement Table */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold tracking-tight">
          Branch-Wise Placement Summary
        </h2>
        <Card className="surface-elevated rounded-2xl overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Branch</TableHead>
                <TableHead>Students</TableHead>
                <TableHead>Placed</TableHead>
                <TableHead>Placement %</TableHead>
                <TableHead>Applications</TableHead>
                <TableHead>Avg CTC</TableHead>
                <TableHead>Highest CTC</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.branchStats.map((b) => (
                <TableRow key={b.branchId}>
                  <TableCell className="font-semibold">{b.branchName}</TableCell>
                  <TableCell>{b.totalStudents}</TableCell>
                  <TableCell>{b.placedStudents}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2 min-w-28">
                      <Progress value={b.placementPct} className="h-1.5" />
                      <span className="font-mono text-xs">{b.placementPct}%</span>
                    </div>
                  </TableCell>
                  <TableCell>{b.totalApplications}</TableCell>
                  <TableCell className="font-mono text-xs">
                    {b.avgCtc ? `₹${b.avgCtc.toLocaleString()}` : "—"}
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {b.maxCtc ? `₹${b.maxCtc.toLocaleString()}` : "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </section>

      {/* Student Prep Hub Engagement */}
      {data.topFeedbackTopics.length > 0 && (
        <Card className="surface-elevated rounded-2xl">
          <CardHeader>
            <CardTitle className="text-lg">
              Student Prep Lecture Feedback (Closed-Loop)
            </CardTitle>
            <CardDescription>
              Topics students actively watched or marked helpful in the Preparation Hub
            </CardDescription>
          </CardHeader>
          <Separator />
          <CardContent className="pt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.topFeedbackTopics.map((t) => (
              <div
                key={t.topic}
                className="rounded-xl border bg-muted/25 p-3.5 flex items-center justify-between text-xs"
              >
                <span className="font-semibold">{t.topic}</span>
                <span className="text-muted-foreground font-mono">
                  {t.watched} watched · {t.helpful} helpful
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
