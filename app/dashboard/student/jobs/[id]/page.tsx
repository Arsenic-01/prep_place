import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  Layers,
  PlayCircle,
  XCircle,
  Banknote,
} from "lucide-react";

import { getStudentJobDetail } from "@/actions/jobs.actions";
import { searchYouTubeLecturesRealtime } from "@/lib/youtube-search";
import { ApplyJobButton } from "@/components/student/apply-job-button";
import { WhatIfSimulator } from "@/components/student/what-if-simulator";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { StatCard } from "@/components/layout/stat-card";

export const instant = false;

export default async function StudentJobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const jobId = Number(id);
  if (!Number.isFinite(jobId)) notFound();

  const detail = await getStudentJobDetail(jobId);
  if (!detail) notFound();

  const {
    job,
    rules,
    allowedBranches,
    requiredSkills,
    eligibility,
    semanticMatch,
    studentStats,
    prepResources,
    rounds,
    application,
    isExpired,
  } = detail;

  const skillMatchPct =
    requiredSkills.length > 0
      ? Math.round((eligibility.matchedSkillsCount / requiredSkills.length) * 100)
      : 100;

  const focusTopic =
    eligibility.skillGaps[0]?.skillName ??
    requiredSkills[0]?.skillName ??
    `${job.title} interview`;

  const recommendedLectures = await searchYouTubeLecturesRealtime(
    focusTopic,
    "interview preparation",
    4,
  );

  return (
    <div className="max-w-5xl mx-auto w-full flex flex-col gap-7 pb-12">
      <div>
        <Link
          href="/dashboard/student/jobs"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground mb-4"
        >
          <ArrowLeft className="size-3.5" /> Back to Jobs
        </Link>

        <div className="surface-elevated rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                {job.title}
              </h1>
              {application?.status === "hired" ? (
                <Badge className="bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                  Offer Accepted · Hired
                </Badge>
              ) : application ? (
                <Badge variant="secondary" className="capitalize">
                  Applied · {application.status.replaceAll("_", " ")}
                </Badge>
              ) : eligibility.isEligible ? (
                <Badge className="bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                  Eligible
                </Badge>
              ) : (
                <Badge variant="destructive">Not Eligible</Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground flex items-center gap-2">
              <Building2 className="size-4 text-primary" />
              <span className="font-medium text-foreground">{job.companyName}</span>
              {job.companyIndustry ? `· ${job.companyIndustry}` : ""}
            </p>
          </div>

          <ApplyJobButton
            jobId={job.id}
            isEligible={eligibility.isEligible}
            isExpired={isExpired}
            alreadyApplied={!!application}
          />
        </div>
      </div>

      {/* KEY METRICS */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Annual CTC"
          value={job.ctc ? `₹${Number(job.ctc).toLocaleString()}` : "TBD"}
          icon={Banknote}
          tone="emerald"
        />
        <StatCard
          title="Deadline"
          value={new Date(job.deadline).toLocaleDateString()}
          hint={isExpired ? "Applications closed" : "Apply before midnight"}
          icon={Clock}
          tone="amber"
        />
        <StatCard
          title="Skill Match"
          value={`${skillMatchPct}%`}
          hint={`${eligibility.matchedSkillsCount} of ${requiredSkills.length} target skills`}
          icon={BookOpen}
          tone="primary"
          progress={skillMatchPct}
        />
      </div>

      {job.description && (
        <Card className="surface-elevated rounded-2xl">
          <CardHeader>
            <CardTitle className="text-lg">Job Description</CardTitle>
          </CardHeader>
          <Separator />
          <CardContent className="pt-5 whitespace-pre-line text-sm text-muted-foreground leading-relaxed">
            {job.description}
          </CardContent>
        </Card>
      )}

      {/* ELIGIBILITY CRITERIA */}
      <Card className="surface-elevated rounded-2xl">
        <CardHeader>
          <CardTitle className="text-lg">Eligibility Criteria</CardTitle>
          <CardDescription>
            Automatically checked against your academic profile and mandatory skills
          </CardDescription>
        </CardHeader>
        <Separator />
        <CardContent className="pt-5 space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Min CGPA", value: rules?.minCgpa ?? "Any" },
              {
                label: "Min 10th %",
                value: rules?.minTenthPct ? `${rules.minTenthPct}%` : "Any",
              },
              {
                label: "Min 12th %",
                value: rules?.minTwelfthPct ? `${rules.minTwelfthPct}%` : "Any",
              },
              { label: "Max Backlogs", value: rules?.maxBacklogs ?? "No limit" },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border bg-muted/35 p-3.5"
              >
                <p className="text-xs text-muted-foreground">{item.label}</p>
                <p className="text-lg font-bold mt-0.5 tabular-nums">
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          {allowedBranches.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground">
                Allowed Branches
              </p>
              <div className="flex flex-wrap gap-1.5">
                {allowedBranches.map((b) => (
                  <Badge key={b.branchId} variant="secondary">
                    {b.branchName}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {application?.status === "hired" ? (
            <Alert variant="success">
              <CheckCircle2 className="size-4" />
              <AlertTitle>Offer Accepted — You Are Hired</AlertTitle>
              <AlertDescription>
                You have accepted an offer for this position. Track onboarding and offer details in My Applications.
              </AlertDescription>
            </Alert>
          ) : eligibility.constraints.length > 0 ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-muted/30 px-4 py-3 text-xs">
                <span className="font-semibold text-foreground">
                  Why am I ineligible? ({eligibility.constraints.length} failed constraint{eligibility.constraints.length === 1 ? "" : "s"})
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {eligibility.hasHardBlocker ? (
                    <Badge variant="destructive" className="text-[10px]">
                      Hard restriction — cannot unlock via study alone
                    </Badge>
                  ) : (
                    <>
                      <Badge variant="secondary" className="text-[10px]">
                        Est. prep: ~{eligibility.estimatedResolutionHours}h
                      </Badge>
                      <Badge
                        variant={eligibility.deadlineFeasible ? "outline" : "destructive"}
                        className="text-[10px]"
                      >
                        {eligibility.deadlineFeasible
                          ? "Feasible before deadline"
                          : "Tight / infeasible before deadline"}
                      </Badge>
                    </>
                  )}
                </div>
              </div>

              {eligibility.nonResolvableConstraints.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-destructive uppercase tracking-wide">
                    Non-Resolvable Restrictions ({eligibility.nonResolvableConstraints.length})
                  </p>
                  <div className="grid gap-2.5">
                    {eligibility.nonResolvableConstraints.map((c, i) => (
                      <div
                        key={i}
                        className="rounded-xl border border-destructive/30 bg-destructive/[0.04] p-3.5 text-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="font-semibold text-foreground">{c.label}</span>
                          <Badge variant="outline" className="text-[10px] capitalize">
                            {c.type.replaceAll("_", " ")}
                          </Badge>
                        </div>
                        <p className="text-muted-foreground">
                          Required: <strong>{c.requiredValue}</strong> · Current:{" "}
                          <strong>{c.currentValue}</strong> · Gap:{" "}
                          <strong>{c.difference}</strong>
                        </p>
                        <p className="text-muted-foreground">{c.explanation}</p>
                        <p className="text-foreground/90 font-medium">
                          Recommendation: {c.recommendedAction}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {eligibility.actionableConstraints.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wide">
                    Actionable Improvements ({eligibility.actionableConstraints.length})
                  </p>
                  <div className="grid gap-2.5">
                    {eligibility.actionableConstraints.map((c, i) => (
                      <div
                        key={i}
                        className="rounded-xl border border-amber-500/30 bg-amber-500/[0.05] p-3.5 text-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="font-semibold text-foreground">{c.label}</span>
                          <div className="flex items-center gap-1.5">
                            <Badge variant="outline" className="text-[10px] capitalize">
                              {c.type.replaceAll("_", " ")}
                            </Badge>
                            {c.estimatedHours > 0 && (
                              <Badge variant="secondary" className="text-[10px]">
                                ~{c.estimatedHours}h
                              </Badge>
                            )}
                          </div>
                        </div>
                        <p className="text-muted-foreground">
                          Required: <strong>{c.requiredValue}</strong> · Current:{" "}
                          <strong>{c.currentValue}</strong> · Gap:{" "}
                          <strong>{c.difference}</strong>
                        </p>
                        <p className="text-foreground/90 font-medium">
                          Next step: {c.recommendedAction}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {eligibility.minimalImprovementSet.length > 0 && (
                <div className="rounded-xl border border-primary/25 bg-primary/[0.04] p-4 space-y-2 text-xs">
                  <p className="font-semibold text-primary">
                    Minimum Requirements to Unlock This Job (~{eligibility.estimatedResolutionHours}h total)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {eligibility.minimalImprovementSet.map((m) => (
                      <Badge key={m.skillId} variant="secondary" className="font-mono text-[11px]">
                        {m.skillName}: Lvl {m.fromLevel} → {m.toLevel} (~{m.estimatedHours}h)
                        {m.isPrerequisite ? " · prereq" : ""}
                      </Badge>
                    ))}
                  </div>
                  <p className="text-muted-foreground">
                    Note: Projected eligibility requires verified skill proficiency through assessment — watching tutorials alone does not automatically verify a skill.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <Alert variant="success">
              <CheckCircle2 className="size-4" />
              <AlertTitle>You Qualify!</AlertTitle>
              <AlertDescription>
                You meet all academic &amp; mandatory skill criteria for this role.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* FAIR-CHANCE SHORTLIST PRIORITY (TWO-TIER ML MODEL) */}
      {application?.status !== "hired" && (
        <Card className="surface-elevated rounded-2xl">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-lg">
                  Round 1 Shortlist Priority
                </CardTitle>
                <CardDescription>
                  Deterministic criteria guarantee Round 1 shortlisting; strong
                  grades + projects rank highest. Borderline 10th/12th shortfalls
                  are evaluated by a trained Logistic Regression model.
                </CardDescription>
              </div>
              <Badge
                className={
                  eligibility.fairChance.tier === "tier_1_top_priority"
                    ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20"
                    : eligibility.fairChance.tier === "tier_2_fair_chance"
                      ? "bg-sky-500/12 text-sky-700 dark:text-sky-400 border border-sky-500/25"
                      : undefined
                }
                variant={
                  eligibility.fairChance.tier === "ineligible"
                    ? "destructive"
                    : "secondary"
                }
              >
                {eligibility.fairChance.tierLabel}
              </Badge>
            </div>
          </CardHeader>
          <Separator />
          <CardContent className="pt-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border bg-muted/25 p-4 text-xs">
              <p className="text-muted-foreground max-w-xl leading-relaxed">
                {eligibility.fairChance.reason}
              </p>
              <div className="text-left sm:text-right shrink-0">
                <p className="text-[11px] text-muted-foreground">Model Score</p>
                <p className="text-2xl font-bold tabular-nums">
                  {eligibility.fairChance.modelScorePct}%
                </p>
                <p className="text-[10px] text-muted-foreground">
                  Acc {(eligibility.fairChance.modelMetrics.accuracy * 100).toFixed(1)}% ·
                  AUC {eligibility.fairChance.modelMetrics.rocAuc.toFixed(3)}
                </p>
              </div>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {eligibility.fairChance.factors.map((f) => (
                <div
                  key={f.feature}
                  className="rounded-xl border bg-card p-3 flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-semibold">{f.label}</p>
                    <p className="text-muted-foreground">{f.valueText}</p>
                  </div>
                  <Badge
                    variant={f.contribution >= 0 ? "secondary" : "outline"}
                    className={
                      f.contribution >= 0
                        ? "font-mono text-[10px] text-emerald-700 dark:text-emerald-400"
                        : "font-mono text-[10px] text-destructive"
                    }
                  >
                    {f.contribution >= 0 ? "+" : ""}
                    {f.contribution.toFixed(2)}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* WHAT-IF SHORTLIST SIMULATOR */}
      <WhatIfSimulator
        initialCgpa={studentStats.cgpa}
        tenthPct={studentStats.tenthPct}
        twelfthPct={studentStats.twelfthPct}
        initialBacklogs={studentStats.backlogs}
        initialProjects={studentStats.projectCount}
        hasResume={studentStats.hasResume}
        minCgpa={rules?.minCgpa ? Number(rules.minCgpa) : null}
        minTenthPct={rules?.minTenthPct ? Number(rules.minTenthPct) : null}
        minTwelfthPct={rules?.minTwelfthPct ? Number(rules.minTwelfthPct) : null}
        maxBacklogs={rules?.maxBacklogs ?? null}
        initialMandatoryPct={semanticMatch.mandatoryCoverage}
        initialPreferredPct={semanticMatch.preferredCoverage}
      />

      {/* SEMANTIC SKILL PROOF & EVIDENCE FROM RESUME/PROJECTS */}
      {requiredSkills.length > 0 && semanticMatch.provenSkills.length > 0 && (
        <Card className="surface-elevated rounded-2xl">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-400" />
              Matched Skills &amp; Resume Evidence ({semanticMatch.semanticScore}%)
            </CardTitle>
            <CardDescription>
              Verified against your profile skills, project bullets, and resume text
            </CardDescription>
          </CardHeader>
          <Separator />
          <CardContent className="pt-5 grid gap-3 sm:grid-cols-2">
            {semanticMatch.provenSkills.map((sk) => (
              <div
                key={sk.skillId}
                className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.04] p-3.5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm">{sk.skillName}</span>
                  <Badge variant="secondary" className="text-[10px]">
                    {sk.matchedVia === "semantic_alias"
                      ? "Semantic match"
                      : sk.matchedVia === "project_evidence"
                        ? "From project"
                        : `Level ${sk.currentProficiency}/5`}
                  </Badge>
                </div>
                {sk.evidenceSnippet && (
                  <p className="text-[11px] text-muted-foreground italic border-l-2 border-emerald-500/40 pl-2">
                    &ldquo;{sk.evidenceSnippet}&rdquo;
                  </p>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* PREP SUGGESTIONS */}
      <Card className="surface-elevated rounded-2xl">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <BookOpen className="size-5 text-primary" />
            Preparation &amp; Learning Recommendations
          </CardTitle>
          <CardDescription>
            Based on your current skills compared to this role’s requirements
          </CardDescription>
        </CardHeader>
        <Separator />
        <CardContent className="pt-5 space-y-5">
          {requiredSkills.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No specific technical skills listed for this job. Focus on core
              DSA, DBMS, OS, and aptitude preparation.
            </p>
          ) : (
            <>
              {eligibility.skillGaps.length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {eligibility.skillGaps.map((gap) => {
                    const ratio = Math.round(
                      (gap.currentProficiency / gap.requiredProficiency) * 100,
                    );
                    return (
                      <div
                        key={gap.skillId}
                        className="rounded-xl border bg-card p-4 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-semibold text-sm">{gap.skillName}</p>
                          <Badge
                            variant={gap.isMandatory ? "destructive" : "secondary"}
                          >
                            {gap.isMandatory ? "Mandatory" : "Recommended"}
                          </Badge>
                        </div>
                        <Progress value={ratio} />
                        <p className="text-xs text-muted-foreground">
                          Your level: <strong>{gap.currentProficiency}/5</strong> · Target:{" "}
                          <strong>{gap.requiredProficiency}/5</strong>
                        </p>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <Alert variant="success">
                  <CheckCircle2 className="size-4" />
                  <AlertTitle>Strong Skill Alignment</AlertTitle>
                  <AlertDescription>
                    Your current skills meet or exceed all target proficiencies for this job.
                  </AlertDescription>
                </Alert>
              )}

              {prepResources.length > 0 && (
                <div className="space-y-3">
                  <p className="text-sm font-semibold flex items-center gap-1.5">
                    <BookOpen className="size-4 text-primary" />
                    Curated Study Resources
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {prepResources.map((res) => (
                      <a
                        key={res.id}
                        href={res.url}
                        target="_blank"
                        rel="noreferrer"
                        className="group rounded-xl border p-4 hover:border-primary/40 hover:bg-primary/[0.02] transition-all flex items-start justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <p className="font-semibold text-sm group-hover:text-primary transition-colors">
                            {res.title}
                          </p>
                          <p className="text-xs text-muted-foreground capitalize">
                            {res.skillName} · {res.resourceType} · {res.difficulty}
                            {res.estimatedHours ? ` · ~${res.estimatedHours}h` : ""}
                          </p>
                        </div>
                        <ExternalLink className="size-4 text-muted-foreground group-hover:text-primary shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {recommendedLectures.length > 0 && (
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold flex items-center gap-1.5">
                  <PlayCircle className="size-4 text-primary" />
                  Recommended YouTube Lectures
                </p>
                <Link
                  href="/dashboard/student/prep"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Full Study Plan &rarr;
                </Link>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {recommendedLectures.map((lec) => (
                  <a
                    key={lec.videoId}
                    href={lec.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group rounded-xl border overflow-hidden hover:border-primary/40 transition-colors flex flex-col sm:flex-row gap-3 p-2.5"
                  >
                    <div className="relative sm:w-36 aspect-video rounded-lg overflow-hidden bg-muted shrink-0">
                      <img
                        src={lec.thumbnail}
                        alt={lec.title}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                      {lec.duration && (
                        <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 py-0.5 font-mono text-[10px] text-white">
                          {lec.duration}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1 flex flex-col justify-between py-0.5">
                      <p className="font-semibold text-xs leading-snug line-clamp-2 group-hover:text-primary transition-colors">
                        {lec.title}
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-1 truncate">
                        {lec.channel} · {lec.viewsText}
                      </p>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* HIRING PIPELINE */}
      {rounds.length > 0 && (
        <Card className="surface-elevated rounded-2xl">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Layers className="size-5 text-primary" />
              Hiring Rounds ({rounds.length})
            </CardTitle>
          </CardHeader>
          <Separator />
          <CardContent className="pt-5">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {rounds.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl border bg-muted/25 p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-bold text-primary">
                      ROUND 0{r.roundNumber}
                    </span>
                    <Badge variant="outline" className="text-[10px] capitalize">
                      {r.roundType.replaceAll("_", " ")}
                    </Badge>
                  </div>
                  <p className="font-bold text-sm">{r.name}</p>
                  {r.instructions && (
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {r.instructions}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
