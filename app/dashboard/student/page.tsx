import { connection } from "next/server";
import Link from "next/link";
import {
  Briefcase,
  FileText,
  Calendar,
  UserCheck,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ExternalLink,
  ChevronRight,
  Sparkles,
  Building2,
  ArrowRight,
  MapPin,
  Award,
} from "lucide-react";

import { requireAuthUser } from "@/lib/auth";
import { getStudentDashboardData } from "@/actions/student.actions";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { PageHeader } from "@/components/layout/page-header";
import { StatCard } from "@/components/layout/stat-card";
import { cn } from "cn";

export const instant = false;

export default async function StudentDashboardOverview() {
  await connection();
  const user = await requireAuthUser();

  const data = await getStudentDashboardData(user.id);

  if (!data) {
    return (
      <div className="p-10 text-center border rounded-2xl border-dashed">
        <h2 className="text-xl font-bold">Profile Not Linked</h2>
        <p className="text-muted-foreground mt-2 text-sm">
          Please contact the placement cell to map your account.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-7 pb-12">
      <PageHeader
        eyebrow="Student Dashboard"
        title="Placement Overview"
        description="View eligible jobs, application progress, upcoming interviews, and your study plan."
        actions={
          <>
            <Link
              href="/dashboard/student/prep"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "gap-1.5 rounded-lg",
              )}
            >
              <Sparkles className="size-4" />
              Study Plan
            </Link>
            <Link
              href="/dashboard/student/jobs"
              className={cn(buttonVariants({ size: "sm" }), "gap-1.5 rounded-lg")}
            >
              Browse Jobs <ArrowRight className="size-3.5" />
            </Link>
          </>
        }
      />

      {/* TOP KPI CARDS */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Eligible Jobs"
          value={data.metrics.eligibleJobs}
          hint="Matched against your profile"
          icon={Briefcase}
          tone="emerald"
        />
        <StatCard
          title="Active Applications"
          value={data.metrics.activeApplications}
          hint="In pipeline review"
          icon={FileText}
          tone="primary"
        />
        <StatCard
          title="Upcoming Interviews"
          value={data.metrics.upcomingInterviews}
          hint="Scheduled rounds"
          icon={Calendar}
          tone="violet"
        />
        <StatCard
          title="Profile Readiness"
          value={`${data.metrics.profileCompletion}%`}
          hint={
            data.metrics.profileCompletion === 100
              ? "Fully placement ready"
              : "Complete checklist to unlock more"
          }
          icon={UserCheck}
          tone="amber"
          progress={data.metrics.profileCompletion}
        />
      </div>

      {/* PLACED BANNER */}
      {data.placedApp && (
        <Alert variant="success">
          <Award className="size-4" />
          <AlertTitle>Placed — Offer Accepted</AlertTitle>
          <AlertDescription>
            You have accepted an offer for{" "}
            <strong>{data.placedApp.jobTitle}</strong> at{" "}
            <strong>{data.placedApp.companyName}</strong>
            {data.acceptedPackageCtc
              ? ` (₹${data.acceptedPackageCtc.toLocaleString()}/yr). You can still apply to roles offering ≥ ₹${data.acceptedPackageCtc.toLocaleString()}.`
              : "."}{" "}
            <Link
              href="/dashboard/student/applications"
              className="underline font-medium"
            >
              View in My Applications
            </Link>
            .
          </AlertDescription>
        </Alert>
      )}

      {/* ACTION REQUIRED BANNER */}
      {data.actionsRequired.length > 0 && (
        <Alert variant="warning">
          <AlertCircle className="size-4" />
          <AlertTitle>Action Required</AlertTitle>
          <AlertDescription>
            <ul className="list-disc pl-4 space-y-0.5">
              {data.actionsRequired.map((action, i) => (
                <li key={i}>{action}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-7 lg:grid-cols-3">
        {/* LEFT COLUMN */}
        <div className="lg:col-span-2 flex flex-col gap-7 min-w-0">
          {/* RECOMMENDED JOBS */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <h2 className="text-lg font-bold tracking-tight">
                  Recommended Jobs
                </h2>
                <p className="text-xs text-muted-foreground">
                  TPO-approved roles matching all your eligibility criteria
                </p>
              </div>
              <Link
                href="/dashboard/student/jobs"
                className="text-xs font-semibold text-primary hover:underline flex items-center gap-0.5"
              >
                View all <ChevronRight className="size-3.5" />
              </Link>
            </div>

            {data.recommendedJobs.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {data.recommendedJobs.map((job) => (
                  <Card
                    key={job.id}
                    className="surface-elevated rounded-2xl transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 flex flex-col"
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                        <div className="flex items-center gap-1.5">
                          <Badge className="bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                            Eligible
                          </Badge>
                          {job.packageUpgradeDelta !== null && (
                            <Badge variant="outline" className="text-[10px]">
                              {job.packageUpgradeDelta > 0
                                ? `+₹${job.packageUpgradeDelta.toLocaleString()}`
                                : "Same CTC"}
                            </Badge>
                          )}
                        </div>
                        {job.isExpiringSoon && (
                          <Badge
                            variant="outline"
                            className="text-amber-600 dark:text-amber-400 border-amber-500/30 bg-amber-500/8 gap-1"
                          >
                            <Clock className="size-3" /> Closing soon
                          </Badge>
                        )}
                      </div>
                      <CardTitle className="text-base leading-snug">
                        {job.title}
                      </CardTitle>
                      <CardDescription className="flex items-center gap-1.5 text-xs">
                        <Building2 className="size-3.5" /> {job.companyName}
                      </CardDescription>
                    </CardHeader>

                    <CardContent className="pt-0 flex-1 flex flex-col gap-4">
                      <div className="grid grid-cols-2 gap-2 rounded-xl bg-muted/45 p-3 text-xs">
                        <div>
                          <p className="text-muted-foreground">CTC</p>
                          <p className="font-semibold text-foreground tabular-nums">
                            {job.ctc
                              ? `₹${Number(job.ctc).toLocaleString()}`
                              : "TBD"}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Deadline</p>
                          <p className="font-semibold text-foreground">
                            {new Date(job.deadline).toLocaleDateString()}
                          </p>
                        </div>
                      </div>

                      {job.skillGaps && job.skillGaps.length > 0 && (
                        <div className="flex items-start gap-1.5 text-[11px] text-amber-700 dark:text-amber-400">
                          <Sparkles className="size-3.5 shrink-0 mt-0.5" />
                          <span>
                            Prep:{" "}
                            {job.skillGaps
                              .slice(0, 3)
                              .map((g) => g.skillName)
                              .join(", ")}
                          </span>
                        </div>
                      )}

                      <div className="mt-auto">
                        <Link
                          href={`/dashboard/student/jobs/${job.id}`}
                          className={cn(
                            buttonVariants({ size: "sm" }),
                            "w-full gap-1.5 rounded-lg",
                          )}
                        >
                          View Details &amp; Apply
                          <ArrowRight className="size-3.5" />
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed bg-muted/20 p-10 text-center text-sm text-muted-foreground">
                {data.placedApp
                  ? "No other open eligible jobs right now. Your accepted offer is shown above and in My Applications."
                  : "No perfectly matching jobs right now. Complete your profile or check the \u201cAlmost Eligible\u201d section below."}
              </div>
            )}
          </section>

          {/* ALMOST ELIGIBLE */}
          {data.almostEligibleJobs.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-lg font-bold tracking-tight">
                Almost Eligible For
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {data.almostEligibleJobs.map((job) => (
                  <Card
                    key={job.id}
                    className="rounded-2xl border-dashed bg-muted/25"
                  >
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base">{job.title}</CardTitle>
                      <CardDescription>{job.companyName}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-destructive">
                          Missing Criteria
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {job.missingCriteria.map((c: string, i: number) => (
                            <Badge
                              key={i}
                              variant="destructive"
                              className="text-[10px]"
                            >
                              {c}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      <Link
                        href={`/dashboard/student/jobs/${job.id}`}
                        className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
                      >
                        See Prep Plan <ChevronRight className="size-3" />
                      </Link>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          )}

          {/* RECENT APPLICATION ACTIVITY */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold tracking-tight">
                Recent Applications
              </h2>
              <Link
                href="/dashboard/student/applications"
                className="text-xs font-semibold text-primary hover:underline flex items-center gap-0.5"
              >
                Track all <ChevronRight className="size-3.5" />
              </Link>
            </div>
            <Card className="surface-elevated rounded-2xl overflow-hidden">
              {data.recentApps.length > 0 ? (
                <div className="divide-y divide-border/70">
                  {data.recentApps.map((app) => (
                    <Link
                      key={app.id}
                      href="/dashboard/student/applications"
                      className="p-4 flex items-center justify-between gap-4 hover:bg-muted/40 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-sm truncate">
                          {app.jobTitle}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {app.companyName} · Updated{" "}
                          {new Date(app.updatedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <Badge variant="secondary" className="capitalize shrink-0">
                        {app.status.replaceAll("_", " ")}
                      </Badge>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-sm text-muted-foreground">
                  No recent applications yet.
                </div>
              )}
            </Card>
          </section>

          {/* TOP SKILLS IN DEMAND VS STUDENT PROFILE */}
          {data.topDemandedSkills.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold tracking-tight">
                    Most Requested Skills Across Open Jobs
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Your current level compared to active recruiter requirements
                  </p>
                </div>
                <Link
                  href="/dashboard/student/prep"
                  className="text-xs font-semibold text-primary hover:underline flex items-center gap-0.5"
                >
                  Open Study Plan <ChevronRight className="size-3.5" />
                </Link>
              </div>
              <Card className="surface-elevated rounded-2xl p-5 grid gap-4 sm:grid-cols-2">
                {data.topDemandedSkills.map((sk) => {
                  const pct = Math.min(
                    100,
                    Math.round((sk.studentLevel / Math.max(1, sk.maxReq)) * 100),
                  );
                  const covered = sk.studentLevel >= sk.maxReq;
                  return (
                    <div key={sk.skillId} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold flex items-center gap-1.5">
                          {sk.skillName}
                          {sk.mandatoryCount > 0 && (
                            <Badge variant="outline" className="text-[9px] px-1 py-0 h-4">
                              Req
                            </Badge>
                          )}
                        </span>
                        <span
                          className={cn(
                            "font-mono text-[11px]",
                            covered
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-muted-foreground",
                          )}
                        >
                          L{sk.studentLevel}/L{sk.maxReq} · {sk.jobCount} job(s)
                        </span>
                      </div>
                      <Progress value={pct} />
                    </div>
                  );
                })}
              </Card>
            </section>
          )}
        </div>

        {/* RIGHT COLUMN */}
        <div className="flex flex-col gap-7">
          {/* PLACEMENT READINESS CHECKLIST */}
          <Card className="surface-elevated rounded-2xl">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold">
                Placement Readiness
              </CardTitle>
              <CardDescription className="text-xs">
                {data.checklist.filter((c) => c.completed).length} of{" "}
                {data.checklist.length} milestones complete
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3.5">
                {data.checklist.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    {item.completed ? (
                      <CheckCircle2 className="size-4.5 text-emerald-500 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="size-4.5 text-muted-foreground/40 shrink-0 mt-0.5" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p
                        className={cn(
                          "text-sm font-medium leading-tight",
                          item.completed
                            ? "text-foreground"
                            : "text-muted-foreground",
                        )}
                      >
                        {item.label}
                      </p>
                      {!item.completed && (
                        <Link
                          href={item.href}
                          className="text-xs font-medium text-primary hover:underline mt-0.5 inline-block"
                        >
                          Complete now &rarr;
                        </Link>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {/* UPCOMING INTERVIEWS */}
          <section className="space-y-3">
            <h2 className="text-base font-bold tracking-tight">
              Upcoming Interviews
            </h2>
            {data.upcomingInts.length > 0 ? (
              <div className="space-y-3">
                {data.upcomingInts.map((iv) => (
                  <Card
                    key={iv.id}
                    className="surface-elevated rounded-2xl relative overflow-hidden"
                  >
                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary" />
                    <CardContent className="p-4 pl-5 space-y-2">
                      <p className="text-[11px] font-semibold text-primary uppercase tracking-wider">
                        {iv.scheduledAt
                          ? new Date(iv.scheduledAt).toLocaleString([], {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "Time TBD"}
                      </p>
                      <div>
                        <p className="font-bold text-sm">{iv.companyName}</p>
                        <p className="text-xs text-muted-foreground">
                          Round {iv.roundNumber}: {iv.roundName}
                        </p>
                      </div>
                      {iv.mode === "online" && iv.meetingUrl && (
                        <a
                          href={iv.meetingUrl}
                          target="_blank"
                          rel="noreferrer"
                          className={cn(
                            buttonVariants({ variant: "secondary", size: "sm" }),
                            "w-full gap-1.5 mt-1",
                          )}
                        >
                          Join Meeting <ExternalLink className="size-3.5" />
                        </a>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed p-6 text-center text-xs text-muted-foreground">
                <Calendar className="size-7 mx-auto text-muted-foreground/30 mb-2" />
                No interviews scheduled yet.
              </div>
            )}
          </section>

          {/* UPCOMING DRIVES */}
          <section className="space-y-3">
            <h2 className="text-base font-bold tracking-tight">
              Upcoming Drives
            </h2>
            {data.upcomingDrives.length > 0 ? (
              <div className="space-y-3">
                {data.upcomingDrives.map((drive) => (
                  <Card key={drive.id} className="surface-elevated rounded-2xl">
                    <CardContent className="p-4 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="outline" className="text-[10px] capitalize">
                          {drive.driveMode}
                        </Badge>
                        <span className="text-[11px] font-medium text-muted-foreground">
                          {new Date(drive.driveDate).toLocaleDateString([], {
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                      </div>
                      <h3 className="font-bold text-sm leading-snug">
                        {drive.title}
                      </h3>
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Building2 className="size-3" /> {drive.companyName}
                      </p>
                      {drive.venue && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <MapPin className="size-3" /> {drive.venue}
                        </p>
                      )}
                      {drive.jobId && (
                        <Link
                          href={`/dashboard/student/jobs/${drive.jobId}`}
                          className="text-xs font-semibold text-primary hover:underline pt-1 inline-flex items-center gap-0.5"
                        >
                          View Job <ChevronRight className="size-3" />
                        </Link>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed p-6 text-center text-xs text-muted-foreground">
                No upcoming drives scheduled yet.
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
