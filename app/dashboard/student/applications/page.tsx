import { connection } from "next/server";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  FileText,
  Award,
  XCircle,
  ExternalLink,
  Building2,
  ArrowRight,
} from "lucide-react";

import { getStudentApplications } from "@/actions/jobs.actions";
import { OfferResponseButtons } from "@/components/student/offer-response-buttons";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { PageHeader } from "@/components/layout/page-header";
import { cn } from "cn";

export const instant = false;

export default async function StudentApplicationsPage() {
  await connection();
  const apps = await getStudentApplications();

  return (
    <div className="max-w-5xl mx-auto w-full flex flex-col gap-7 pb-12">
      <PageHeader
        eyebrow="Application Tracker"
        title="My Applications"
        description="Follow your OA shortlisting, round-by-round interview progress, scores, feedback, and digital job offers."
        actions={
          <Link
            href="/dashboard/student/jobs"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-1.5")}
          >
            Browse More Jobs <ArrowRight className="size-3.5" />
          </Link>
        }
      />

      {apps.length === 0 ? (
        <div className="rounded-2xl border border-dashed bg-muted/20 p-14 text-center">
          <FileText className="size-10 mx-auto text-muted-foreground/35 mb-3" />
          <h2 className="text-lg font-bold">No applications yet</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Browse eligible jobs and apply to start tracking your interview rounds.
          </p>
          <Link
            href="/dashboard/student/jobs"
            className={cn(buttonVariants({ size: "sm" }), "mt-4 gap-1.5")}
          >
            Browse Jobs <ArrowRight className="size-3.5" />
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {apps.map((app) => (
            <Card key={app.id} className="surface-elevated rounded-2xl overflow-hidden">
              <CardHeader className="bg-muted/20 pb-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-xl">{app.jobTitle}</CardTitle>
                    <CardDescription className="flex items-center gap-2 mt-1 text-xs">
                      <Building2 className="size-3.5" />
                      <span className="font-medium text-foreground">
                        {app.companyName}
                      </span>
                      · Applied {new Date(app.appliedAt).toLocaleDateString()}
                    </CardDescription>
                  </div>
                  <Badge
                    variant={
                      app.status === "rejected" || app.status === "withdrawn"
                        ? "destructive"
                        : app.status === "hired" || app.status === "offered"
                          ? "default"
                          : "secondary"
                    }
                    className="w-fit capitalize px-3 py-1 rounded-full"
                  >
                    {app.status.replaceAll("_", " ")}
                  </Badge>
                </div>
              </CardHeader>

              <Separator />

              <CardContent className="pt-6 space-y-6">
                {/* ROUND-BY-ROUND TIMELINE */}
                {app.roundTimeline.length > 0 ? (
                  <div className="space-y-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Selection Pipeline
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {app.roundTimeline.map((rt) => {
                        const iv = rt.interview;
                        const result = iv?.result ?? "not_reached";
                        const isPassed = result === "pass";
                        const isFailed = result === "fail" || result === "no_show";
                        const isScheduled =
                          iv &&
                          (iv.status === "scheduled" || iv.status === "rescheduled") &&
                          result === "pending";

                        return (
                          <div
                            key={rt.id}
                            className={cn(
                              "rounded-xl border p-4 space-y-2 transition-colors",
                              isPassed &&
                                "border-emerald-500/35 bg-emerald-500/[0.04]",
                              isFailed &&
                                "border-destructive/35 bg-destructive/[0.04]",
                              isScheduled &&
                                "border-primary/40 bg-primary/[0.04]",
                              !iv && "bg-muted/20 opacity-80",
                            )}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-[11px] font-bold text-muted-foreground">
                                ROUND 0{rt.roundNumber}
                              </span>
                              {isPassed ? (
                                <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
                              ) : isFailed ? (
                                <XCircle className="size-4 text-destructive" />
                              ) : isScheduled ? (
                                <span className="size-2.5 rounded-full bg-primary animate-pulse" />
                              ) : (
                                <Clock className="size-4 text-muted-foreground/50" />
                              )}
                            </div>

                            <p className="font-bold text-sm leading-snug">
                              {rt.name}
                            </p>

                            {iv ? (
                              <div className="text-xs text-muted-foreground space-y-1">
                                <div className="flex flex-wrap gap-1.5">
                                  <Badge variant="outline" className="text-[10px] capitalize">
                                    {iv.status}
                                  </Badge>
                                  <Badge
                                    variant={
                                      isPassed
                                        ? "default"
                                        : isFailed
                                          ? "destructive"
                                          : "secondary"
                                    }
                                    className="text-[10px] capitalize"
                                  >
                                    {iv.result}
                                  </Badge>
                                </div>
                                {iv.scheduledAt && (
                                  <p className="pt-1">
                                    {new Date(iv.scheduledAt).toLocaleString()}
                                  </p>
                                )}
                                {iv.score && (
                                  <p>
                                    Score:{" "}
                                    <strong className="text-foreground">
                                      {iv.score}
                                    </strong>
                                  </p>
                                )}
                                {iv.feedback && (
                                  <p className="italic border-l-2 border-border pl-2">
                                    &ldquo;{iv.feedback}&rdquo;
                                  </p>
                                )}
                                {iv.meetingUrl && (
                                  <a
                                    href={iv.meetingUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-primary font-medium hover:underline inline-flex items-center gap-1 pt-1"
                                  >
                                    Join Meeting <ExternalLink className="size-3" />
                                  </a>
                                )}
                              </div>
                            ) : (
                              <p className="text-xs text-muted-foreground">
                                Waiting to reach this round
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Current Status:{" "}
                    <span className="font-semibold capitalize text-foreground">
                      {app.status.replaceAll("_", " ")}
                    </span>
                  </p>
                )}

                {/* OFFERS */}
                {app.offers.length > 0 && (
                  <div className="space-y-2.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <Award className="size-4 text-primary" /> Offer Details
                    </p>
                    {app.offers.map((o) => (
                      <div
                        key={o.id}
                        className="rounded-xl border border-primary/30 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div>
                          <p className="text-2xl font-bold tracking-tight tabular-nums">
                            {o.currency} {Number(o.annualCtc).toLocaleString()}
                            <span className="text-xs font-normal text-muted-foreground ml-1">
                              / year
                            </span>
                          </p>
                          <p className="text-xs text-muted-foreground capitalize mt-0.5">
                            Offer Status: <strong className="text-foreground">{o.status}</strong>
                          </p>
                        </div>
                        {o.status === "pending" && (
                          <OfferResponseButtons offerId={o.id} />
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* STATUS AUDIT TRAIL */}
                {app.history.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-border/60">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Status History (Audit Log)
                    </p>
                    <ol className="space-y-1.5 text-xs">
                      {app.history.map((h) => (
                        <li
                          key={h.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/30 px-3 py-1.5"
                        >
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant="outline" className="capitalize text-[10px]">
                              {h.oldStatus ? h.oldStatus.replaceAll("_", " ") : "new"}
                            </Badge>
                            <ArrowRight className="size-3 text-muted-foreground" />
                            <Badge variant="secondary" className="capitalize text-[10px]">
                              {h.newStatus.replaceAll("_", " ")}
                            </Badge>
                            {h.note && (
                              <span className="text-muted-foreground">
                                — {h.note}
                              </span>
                            )}
                          </div>
                          <span className="font-mono text-[10px] text-muted-foreground">
                            {new Date(h.createdAt).toLocaleString()}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
