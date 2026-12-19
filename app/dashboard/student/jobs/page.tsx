import { connection } from "next/server";
import Link from "next/link";
import {
  Briefcase,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Building2,
  Sparkles,
} from "lucide-react";

import { getStudentJobsCatalog } from "@/actions/jobs.actions";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/layout/page-header";
import { cn } from "cn";

export const instant = false;

export default async function StudentJobsPage() {
  await connection();
  const jobs = await getStudentJobsCatalog();

  if (!jobs) {
    return (
      <div className="p-10 border rounded-2xl border-dashed text-center">
        <h2 className="text-xl font-bold">Student Profile Required</h2>
        <p className="text-muted-foreground mt-2 text-sm">
          Complete your profile before browsing jobs.
        </p>
      </div>
    );
  }

  const eligible = jobs.filter((j) => j.eligibility.isEligible && !j.isExpired);
  const ineligibleOrExpired = jobs.filter(
    (j) => !j.eligibility.isEligible || j.isExpired,
  );

  return (
    <div className="max-w-6xl mx-auto w-full flex flex-col gap-6 px-4 sm:px-6 lg:px-8 pb-12">
      <PageHeader
        eyebrow="Placement Opportunities"
        title="Browse Jobs"
        description="TPO-approved roles automatically filtered against your 10th, 12th, CGPA, backlogs, branch, and resume skills."
      />

      <Tabs defaultValue="eligible" className="w-full">
        <TabsList>
          <TabsTrigger value="eligible">
            <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
            Eligible ({eligible.length})
          </TabsTrigger>
          <TabsTrigger value="other">
            <AlertTriangle className="size-4 text-amber-600 dark:text-amber-400" />
            Other / Closed ({ineligibleOrExpired.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="eligible">
          {eligible.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {eligible.map((j) => (
                <Card
                  key={j.id}
                  className="surface-elevated rounded-2xl flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40"
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      {j.application ? (
                        <Badge variant="secondary" className="capitalize">
                          {j.application.status.replaceAll("_", " ")}
                        </Badge>
                      ) : (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {j.eligibility.fairChance.tier === "tier_1_top_priority" ? (
                            <Badge className="bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                              Top Priority · Grades + Projects
                            </Badge>
                          ) : j.eligibility.fairChance.tier === "tier_2_fair_chance" ? (
                            <Badge className="bg-sky-500/12 text-sky-700 dark:text-sky-400 border border-sky-500/25">
                              Fair-Chance Review
                            </Badge>
                          ) : (
                            <Badge className="bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                              Eligible
                            </Badge>
                          )}
                          {j.eligibility.packageUpgradeDelta !== null && (
                            <Badge variant="outline" className="text-[10px]">
                              {j.eligibility.packageUpgradeDelta > 0
                                ? `+₹${j.eligibility.packageUpgradeDelta.toLocaleString()}`
                                : "Same CTC"}
                            </Badge>
                          )}
                        </div>
                      )}
                      <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                        <Clock className="size-3" />
                        {new Date(j.deadline).toLocaleDateString()}
                      </span>
                    </div>
                    <CardTitle className="text-lg leading-snug">
                      {j.title}
                    </CardTitle>
                    <CardDescription className="flex items-center gap-1.5 text-xs">
                      <Building2 className="size-3.5" /> {j.companyName}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="flex-1 flex flex-col gap-4 pt-0">
                    <div className="rounded-xl bg-muted/45 p-3 flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Annual CTC</span>
                      <span className="font-bold text-foreground tabular-nums">
                        {j.ctc
                          ? `₹${Number(j.ctc).toLocaleString()}`
                          : "Not disclosed"}
                      </span>
                    </div>

                    {j.eligibility.skillGaps.length > 0 && (
                      <div className="rounded-xl bg-amber-500/8 border border-amber-500/25 p-3 text-xs space-y-1">
                        <p className="font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-1">
                          <Sparkles className="size-3.5" /> Prep Suggestion
                        </p>
                        <p className="text-amber-700 dark:text-amber-400 leading-relaxed">
                          Focus on{" "}
                          {j.eligibility.skillGaps
                            .map((g) => g.skillName)
                            .join(", ")}
                        </p>
                      </div>
                    )}

                    <div className="mt-auto">
                      <Link
                        href={`/dashboard/student/jobs/${j.id}`}
                        prefetch={true}
                        className={cn(
                          buttonVariants(),
                          "w-full gap-1.5 rounded-lg",
                        )}
                      >
                        {j.application?.status === "hired"
                          ? "Accepted · Hired"
                          : j.application
                            ? j.application.status.replaceAll("_", " ")
                            : "Eligible"}
                        <ArrowRight className="size-4" />
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed bg-muted/20 p-12 text-center text-muted-foreground">
              <Briefcase className="size-10 mx-auto mb-3 opacity-35" />
              <p className="font-semibold text-foreground">No eligible active jobs right now</p>
              <p className="text-xs mt-1">
                Upload your resume OCR or complete academic details to unlock more opportunities.
              </p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="other">
          {ineligibleOrExpired.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {ineligibleOrExpired.map((j) => (
                <Card
                  key={j.id}
                  className="rounded-2xl border-dashed bg-muted/20 flex flex-col"
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      {j.application?.status === "hired" ? (
                        <Badge className="bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                          Accepted · Hired
                        </Badge>
                      ) : j.application ? (
                        <Badge variant="secondary" className="capitalize">
                          {j.application.status.replaceAll("_", " ")}
                        </Badge>
                      ) : (
                        <Badge variant="outline">
                          {j.isExpired ? "Closed" : "Not Eligible"}
                        </Badge>
                      )}
                      <span className="text-[11px] text-muted-foreground">
                        {new Date(j.deadline).toLocaleDateString()}
                      </span>
                    </div>
                    <CardTitle className="text-base">{j.title}</CardTitle>
                    <CardDescription>{j.companyName}</CardDescription>
                  </CardHeader>

                  <CardContent className="flex-1 flex flex-col gap-4 pt-0">
                    {j.eligibility.missingCriteria.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {j.eligibility.missingCriteria.map((c, idx) => (
                          <Badge
                            key={idx}
                            variant="destructive"
                            className="text-[10px]"
                          >
                            {c}
                          </Badge>
                        ))}
                      </div>
                    )}

                    <div className="mt-auto">
                      <Link
                        href={`/dashboard/student/jobs/${j.id}`}
                        prefetch={true}
                        className={cn(
                          buttonVariants({ variant: "outline" }),
                          "w-full rounded-lg",
                        )}
                      >
                        View Criteria &amp; Prep Plan
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed p-12 text-center text-sm text-muted-foreground">
              You are eligible for every active job posting!
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
