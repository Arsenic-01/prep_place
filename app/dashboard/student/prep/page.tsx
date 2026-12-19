import { connection } from "next/server";
import Link from "next/link";
import { BookOpen, Calendar, ExternalLink, ArrowRight, CheckCircle2, XCircle, AlertTriangle } from "lucide-react";

import { getStudentPrepHubData } from "@/actions/prep.actions";
import { PrepHubClient } from "@/components/student/prep-hub-client";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { PageHeader } from "@/components/layout/page-header";
import { cn } from "cn";

export const instant = false;

export default async function StudentPrepPage() {
  await connection();
  const data = await getStudentPrepHubData();

  if (!data) {
    return (
      <div className="p-8 border rounded-2xl border-dashed text-center">
        <h2 className="text-lg font-bold">Student Profile Required</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Complete your profile first to access the Preparation Hub.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto w-full flex flex-col gap-7 pb-12">
      <PageHeader
        eyebrow="Preparation Hub"
        title="Personalized Study Plan & Live Lectures"
        description="Compares your skills, resume, and project bullets against open job requirements — showing exactly what to study next with live YouTube lectures."
        actions={
          <Link
            href="/dashboard/student/jobs"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
          >
            Browse Jobs
          </Link>
        }
      />

      {/* Personalized Job-by-Job Prep Feed */}
      {data.jobPrepFeed.length > 0 && (
        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-bold tracking-tight">
              Your Personalized Job Prep Feed ({data.jobPrepFeed.length})
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Missing mandatory and preferred skills matched against your profile,
              projects, and uploaded resume.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {data.jobPrepFeed.map((item) => (
              <Card
                key={item.jobId}
                className="surface-elevated rounded-2xl flex flex-col"
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <CardTitle className="text-base">{item.title}</CardTitle>
                      <CardDescription className="text-xs mt-0.5">
                        {item.companyName} ·{" "}
                        {item.ctc
                          ? `₹${Number(item.ctc).toLocaleString()}`
                          : "CTC TBD"}
                      </CardDescription>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-lg font-bold tabular-nums leading-none">
                        {item.prediction.probability}%
                      </p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        {item.prediction.band}
                      </p>
                    </div>
                  </div>
                </CardHeader>

                <Separator />

                <CardContent className="pt-4 space-y-3 flex-1 flex flex-col">
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-muted-foreground">
                        Semantic Skill Match
                      </span>
                      <span className="font-mono font-semibold">
                        {item.match.semanticScore}%
                      </span>
                    </div>
                    <Progress value={item.match.semanticScore} />
                  </div>

                  {item.match.provenSkills.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 className="size-3" /> Proven (
                        {item.match.provenSkills.length})
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {item.match.provenSkills.map((s) => (
                          <Badge
                            key={s.skillId}
                            variant="secondary"
                            className="text-[10px]"
                          >
                            {s.skillName}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {item.match.missingMandatory.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-[11px] font-medium text-destructive flex items-center gap-1">
                        <XCircle className="size-3" /> Missing Mandatory (
                        {item.match.missingMandatory.length})
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {item.match.missingMandatory.map((s) => (
                          <Badge
                            key={s.skillId}
                            variant="destructive"
                            className="text-[10px]"
                          >
                            {s.skillName}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {(item.match.weakSkills.length > 0 ||
                    item.match.missingPreferred.length > 0) && (
                    <div className="space-y-1">
                      <p className="text-[11px] font-medium text-amber-700 dark:text-amber-400 flex items-center gap-1">
                        <AlertTriangle className="size-3" /> Strengthen / Preferred
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {item.match.weakSkills.map((s) => (
                          <Badge
                            key={`w-${s.skillId}`}
                            variant="outline"
                            className="text-[10px]"
                          >
                            {s.skillName} (L{s.currentProficiency}→L
                            {s.requiredProficiency})
                          </Badge>
                        ))}
                        {item.match.missingPreferred.map((s) => (
                          <Badge
                            key={`p-${s.skillId}`}
                            variant="outline"
                            className="text-[10px]"
                          >
                            {s.skillName} (pref)
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  <p className="text-xs text-muted-foreground border-l-2 border-primary/40 pl-2.5">
                    {item.studyPriorityAction}
                  </p>

                  <div className="mt-auto pt-2">
                    <Link
                      href={`/dashboard/student/jobs/${item.jobId}`}
                      className={cn(
                        buttonVariants({ variant: "outline", size: "sm" }),
                        "w-full gap-1.5",
                      )}
                    >
                      Open Job, Proof &amp; What-If Simulator
                      <ArrowRight className="size-3.5" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Live YouTube Lecture Search & Grid */}
      <PrepHubClient
        skillGaps={data.skillGaps}
        defaultTopic={data.defaultTopic}
        initialVideos={data.initialVideos}
        initialInteractions={data.savedInteractions}
      />

      {/* DB Learning Resources (if added in Postgres) */}
      {data.dbResources.length > 0 && (
        <Card className="surface-elevated rounded-2xl">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <BookOpen className="size-4 text-primary" />
              College / Saved Study Resources
            </CardTitle>
          </CardHeader>
          <Separator />
          <CardContent className="pt-4 grid gap-3 sm:grid-cols-2">
            {data.dbResources.map((res) => (
              <a
                key={res.id}
                href={res.url}
                target="_blank"
                rel="noreferrer"
                className="rounded-xl border p-3.5 hover:border-primary/40 transition-colors flex items-start justify-between gap-3"
              >
                <div>
                  <p className="font-semibold text-sm">{res.title}</p>
                  <p className="text-xs text-muted-foreground capitalize mt-0.5">
                    {res.skillName} · {res.resourceType} · {res.difficulty}
                  </p>
                </div>
                <ExternalLink className="size-4 text-muted-foreground shrink-0" />
              </a>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Upcoming Drives */}
      {data.upcomingDrives.length > 0 && (
        <Card className="surface-elevated rounded-2xl">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Calendar className="size-4 text-primary" />
              Upcoming Drives
            </CardTitle>
          </CardHeader>
          <Separator />
          <CardContent className="pt-4 divide-y divide-border/70">
            {data.upcomingDrives.map((d) => (
              <div
                key={d.id}
                className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4 text-sm"
              >
                <div>
                  <p className="font-semibold">{d.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {d.companyName} ·{" "}
                    {new Date(d.driveDate).toLocaleDateString()}
                  </p>
                </div>
                {d.jobId && (
                  <Link
                    href={`/dashboard/student/jobs/${d.jobId}`}
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Job Details &rarr;
                  </Link>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
