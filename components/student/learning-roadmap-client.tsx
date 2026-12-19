"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  Loader2,
  PlayCircle,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";

import { computeStudentRoadmapAction } from "@/actions/roadmap.actions";
import type {
  LearningRoadmapResult,
  OptimizationMode,
} from "@/lib/learning-optimizer";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { StatCard } from "@/components/layout/stat-card";
import { cn } from "cn";

export function LearningRoadmapClient({
  initialData,
}: {
  initialData: LearningRoadmapResult;
}) {
  const [budget, setBudget] = React.useState(initialData.learningBudgetHours);
  const [dailyHours, setDailyHours] = React.useState(initialData.dailyLearningHours);
  const [mode, setMode] = React.useState<OptimizationMode>(initialData.mode);

  const [applied, setApplied] = React.useState({
    learningBudgetHours: initialData.learningBudgetHours,
    dailyLearningHours: initialData.dailyLearningHours,
    mode: initialData.mode,
  });

  const isInitial =
    applied.learningBudgetHours === initialData.learningBudgetHours &&
    applied.dailyLearningHours === initialData.dailyLearningHours &&
    applied.mode === initialData.mode;

  const { data: roadmap = initialData, isFetching } = useQuery({
    queryKey: [
      "student",
      "roadmap",
      applied.learningBudgetHours,
      applied.dailyLearningHours,
      applied.mode,
    ],
    queryFn: async () => {
      const res = await computeStudentRoadmapAction(applied);
      return res ?? initialData;
    },
    initialData: isInitial ? initialData : undefined,
    staleTime: 60 * 1000,
  });

  const packageRangeText =
    roadmap.packageRangeMin && roadmap.packageRangeMax
      ? roadmap.packageRangeMin === roadmap.packageRangeMax
        ? `₹${(roadmap.packageRangeMax / 100000).toFixed(1)} LPA`
        : `₹${(roadmap.packageRangeMin / 100000).toFixed(1)}–${(roadmap.packageRangeMax / 100000).toFixed(1)} LPA`
      : "—";

  return (
    <div className="space-y-6">
      {/* Controls */}
      <Card className="surface-elevated rounded-2xl">
        <CardContent className="p-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setApplied({
                learningBudgetHours: Number(budget) || 40,
                dailyLearningHours: Number(dailyHours) || 2.5,
                mode,
              });
            }}
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 items-end"
          >
            <div className="space-y-1.5">
              <Label htmlFor="roadmap-budget" className="text-xs">
                Total learning budget (hours)
              </Label>
              <Input
                id="roadmap-budget"
                type="number"
                min={5}
                max={200}
                step={5}
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="roadmap-daily" className="text-xs">
                Daily available hours
              </Label>
              <Input
                id="roadmap-daily"
                type="number"
                min={0.5}
                max={12}
                step={0.5}
                value={dailyHours}
                onChange={(e) => setDailyHours(Number(e.target.value))}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="roadmap-mode" className="text-xs">
                Optimization objective
              </Label>
              <select
                id="roadmap-mode"
                value={mode}
                onChange={(e) => setMode(e.target.value as OptimizationMode)}
                className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm"
              >
                <option value="job_count">Maximize Eligible Jobs</option>
                <option value="salary_weighted">Salary-Weighted (CTC)</option>
              </select>
            </div>

            <Button type="submit" disabled={isFetching} className="w-full">
              {isFetching ? (
                <>
                  <Loader2 className="size-4 mr-1.5 animate-spin" />
                  Optimizing...
                </>
              ) : (
                <>
                  <Compass className="size-4 mr-1.5" />
                  Optimize Roadmap
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Current Eligible"
          value={roadmap.currentEligibleCount}
          hint="Verified right now"
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          title="Projected Eligible"
          value={roadmap.potentialEligibleCount}
          hint={`+${roadmap.additionalOpportunities} additional opportunity(ies)`}
          icon={TrendingUp}
          tone="primary"
        />
        <StatCard
          title="Estimated Prep Time"
          value={`${roadmap.totalEstimatedHours}h`}
          hint={`~${roadmap.estimatedDaysToComplete} days at ${roadmap.dailyLearningHours}h/day`}
          icon={Clock}
          tone="amber"
        />
        <StatCard
          title="Unlocked Package Range"
          value={packageRangeText}
          hint={`Solver: ${roadmap.algorithmUsed === "exact_branch_and_bound" ? "Exact B&B" : "Synergy Greedy"} (${roadmap.executionTimeMs}ms)`}
          icon={Briefcase}
          tone="sky"
        />
      </div>

      {/* Verification Disclaimer */}
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/[0.06] px-4 py-3 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2.5">
        <ShieldAlert className="size-4 shrink-0 mt-0.5" />
        <p>
          <strong>Projected vs Verified Eligibility:</strong> Completing videos or
          study steps does <em>not</em> automatically grant verified skill
          proficiency. Projected jobs require verifying each target skill through
          assessment or faculty review before applying.
        </p>
      </div>

      {/* Recommended Skill Sequence */}
      <Card className="surface-elevated rounded-2xl">
        <CardHeader>
          <CardTitle className="text-lg">
            Recommended Skill Acquisition Sequence ({roadmap.recommendedSequence.length})
          </CardTitle>
          <CardDescription>
            Prerequisite-ordered minimum skill set computed to unlock the maximum
            number of feasible jobs within {roadmap.learningBudgetHours} hours.
          </CardDescription>
        </CardHeader>
        <Separator />
        <CardContent className="pt-5">
          {roadmap.recommendedSequence.length === 0 ? (
            <div className="text-center py-8 text-sm text-muted-foreground space-y-1">
              <p className="font-semibold text-foreground">
                No additional skills unlock new jobs within this budget
              </p>
              <p className="text-xs">
                Try increasing your learning budget or check the inaccessible jobs
                section below for academic or policy restrictions.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {roadmap.recommendedSequence.map((step) => (
                <div
                  key={step.skillId}
                  className="rounded-xl border bg-muted/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold shrink-0">
                      {step.sequenceOrder}
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm">
                          {step.skillName}
                        </span>
                        <Badge variant="outline" className="font-mono text-[10px]">
                          Lvl {step.fromLevel} → {step.targetLevel}
                        </Badge>
                        {step.isPrerequisite && (
                          <Badge variant="secondary" className="text-[10px]">
                            Prerequisite
                          </Badge>
                        )}
                        <Badge variant="outline" className="text-[10px]">
                          {step.estimatedHours}h
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                        <Calendar className="size-3" />
                        Days {step.startDay}–{step.endDay} · Target date{" "}
                        <strong>{step.estimatedCompletionDate}</strong>
                      </p>
                    </div>
                  </div>

                  <Link
                    href={`/dashboard/student/prep`}
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                      "shrink-0 gap-1.5",
                    )}
                  >
                    <PlayCircle className="size-3.5" />
                    Study Lectures
                  </Link>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Newly Eligible Jobs */}
      {roadmap.newlyEligibleJobs.length > 0 && (
        <Card className="surface-elevated rounded-2xl">
          <CardHeader>
            <CardTitle className="text-lg">
              Newly Unlockable Jobs ({roadmap.newlyEligibleJobs.length})
            </CardTitle>
            <CardDescription>
              Roles you would become projected-eligible for after completing the
              recommended sequence before each deadline.
            </CardDescription>
          </CardHeader>
          <Separator />
          <CardContent className="pt-5 grid gap-3 md:grid-cols-2">
            {roadmap.newlyEligibleJobs.map((j) => (
              <div
                key={j.jobId}
                className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.04] p-4 flex flex-col gap-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-sm">{j.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {j.companyName} ·{" "}
                      {j.ctc ? `₹${j.ctc.toLocaleString()}` : "CTC TBD"}
                    </p>
                  </div>
                  <Badge className="bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 text-[10px]">
                    {j.daysBeforeDeadline}d buffer
                  </Badge>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {j.requiredSkillsAdded.map((sk) => (
                    <Badge key={sk} variant="secondary" className="text-[10px]">
                      + {sk}
                    </Badge>
                  ))}
                </div>
                <Link
                  href={`/dashboard/student/jobs/${j.jobId}`}
                  className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-1 mt-auto"
                >
                  Inspect eligibility breakdown <ArrowRight className="size-3" />
                </Link>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Inaccessible Jobs */}
      {roadmap.inaccessibleJobs.length > 0 && (
        <Card className="surface-elevated rounded-2xl">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="size-4 text-amber-500" />
              Jobs Remaining Inaccessible ({roadmap.inaccessibleJobs.length})
            </CardTitle>
            <CardDescription>
              Excluded from recommendations because of academic, branch, policy,
              deadline, or budget constraints.
            </CardDescription>
          </CardHeader>
          <Separator />
          <CardContent className="pt-4 space-y-2.5">
            {roadmap.inaccessibleJobs.map((j) => (
              <div
                key={j.jobId}
                className="rounded-xl border bg-muted/20 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div>
                  <p className="font-semibold">
                    {j.title}{" "}
                    <span className="font-normal text-muted-foreground">
                      · {j.companyName}
                    </span>
                  </p>
                  <p className="text-muted-foreground mt-0.5">
                    {j.reasons.join(" · ")}
                  </p>
                </div>
                <Badge variant="outline" className="text-[10px] capitalize shrink-0 w-fit">
                  {j.reasonCategory.replaceAll("_", " ")}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
