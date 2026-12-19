"use client";

import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  ScanText,
  Layers,
  Users,
  Calendar,
} from "lucide-react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "cn";

const portalData = {
  student: {
    eyebrow: "Role · student",
    title: "From raw resume to placed — with zero guesswork.",
    description:
      "Students upload their PDF or image resume once. PrepPlace extracts skills and projects via OCR, flags eligible jobs, highlights skill gaps with study links, and tracks every interview round.",
    bullets: [
      "Auto-import categorized skills & projects directly from Resume OCR",
      "Real-time Eligible vs. Almost Eligible matching across all drives",
      "Personalized learning resources based on resume skill gaps",
      "Round-by-round timeline with OA scores, feedback & offer actions",
    ],
    previewTitle: "Student Readiness Snapshot",
    previewBadge: "Eligible · 4 Roles",
    stats: [
      { label: "Profile Setup", value: "95%", bar: 95 },
      { label: "Skill Match (SDE)", value: "84%", bar: 84 },
    ],
    rows: [
      { icon: ScanText, label: "Resume OCR Imported", meta: "38 skills · 3 projects" },
      { icon: Sparkles, label: "Prep Focus Suggested", meta: "Docker · System Design" },
      { icon: Layers, label: "Acme Technologies — R2", meta: "Scheduled · Tomorrow" },
    ],
  },
  recruiter: {
    eyebrow: "Role · recruiter",
    title: "Precision shortlisting & structured multi-round hiring.",
    description:
      "Partner companies create multiple job openings with exact academic cutoffs, required skill proficiencies, and custom interview rounds — then advance candidates from OA to offer in one view.",
    bullets: [
      "Post multiple jobs with 10th, 12th, CGPA, backlog & branch rules",
      "Define custom rounds: OA, Technical, GD, and HR interviews",
      "Inspect applicant skills, academic stats & resume readiness",
      "Record scores, feedback, schedule links & issue versioned offers",
    ],
    previewTitle: "Acme Technologies · Hiring Desk",
    previewBadge: "3 Active Roles",
    stats: [
      { label: "OA Completion", value: "78%", bar: 78 },
      { label: "Shortlist Rate", value: "32%", bar: 32 },
    ],
    rows: [
      { icon: Briefcase, label: "Software Engineer (SDE)", meta: "Published · 42 applicants" },
      { icon: Users, label: "OA Shortlisted Pool", meta: "18 candidates ready" },
      { icon: Calendar, label: "Technical Round 2", meta: "6 interviews scheduled" },
    ],
  },
  tpo: {
    eyebrow: "Role · placement_admin",
    title: "Complete campus governance & full application auditability.",
    description:
      "College TPOs verify every company posting before students can see it, track which student applied to which job, onboard partner companies, and schedule upcoming campus drives.",
    bullets: [
      "Approve or reject job listings with immutable job_review logs",
      "Unified student roster showing every student’s applied jobs & stage",
      "Onboard partner companies and manage active recruiter memberships",
      "Publish upcoming placement drives directly to student dashboards",
    ],
    previewTitle: "TPO Command Center",
    previewBadge: "Live Oversight",
    stats: [
      { label: "Jobs Verified", value: "100%", bar: 100 },
      { label: "Student Participation", value: "89%", bar: 89 },
    ],
    rows: [
      { icon: ShieldCheck, label: "Pending Job Approvals", meta: "2 postings in queue" },
      { icon: Building2, label: "Partner Companies", meta: "14 active recruiters" },
      { icon: GraduationCap, label: "Offers Extended", meta: "26 verified placements" },
    ],
  },
} as const;

export function PortalShowcaseTabs() {
  return (
    <Tabs defaultValue="student" className="w-full gap-6">
      <div className="flex justify-center">
        <TabsList className="rounded-full p-1.5 h-12">
          <TabsTrigger value="student" className="rounded-full px-5 h-9 text-sm">
            <GraduationCap className="size-4" />
            Student
          </TabsTrigger>
          <TabsTrigger value="recruiter" className="rounded-full px-5 h-9 text-sm">
            <Briefcase className="size-4" />
            Recruiter
          </TabsTrigger>
          <TabsTrigger value="tpo" className="rounded-full px-5 h-9 text-sm">
            <ShieldCheck className="size-4" />
            College TPO
          </TabsTrigger>
        </TabsList>
      </div>

      {(Object.entries(portalData) as [keyof typeof portalData, (typeof portalData)["student"]][]).map(
        ([key, data]) => (
          <TabsContent key={key} value={key}>
            <div className="surface-elevated rounded-3xl p-6 sm:p-10 grid gap-10 lg:grid-cols-12 items-center">
              <div className="lg:col-span-6 space-y-5">
                <Badge variant="outline" className="font-mono text-[11px] rounded-full px-3">
                  {data.eyebrow}
                </Badge>
                <h3 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight">
                  {data.title}
                </h3>
                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                  {data.description}
                </p>
                <ul className="space-y-2.5 pt-1">
                  {data.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2.5 text-sm">
                      <CheckCircle2 className="size-4 text-primary shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
                <div className="pt-2">
                  <Link
                    href="/dashboard"
                    className={cn(buttonVariants({ variant: "outline" }), "rounded-full gap-2")}
                  >
                    Explore {key === "tpo" ? "TPO Admin" : key === "recruiter" ? "Recruiter" : "Student"} Portal
                    <ArrowRight className="size-4" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="rounded-2xl border border-border/80 bg-muted/30 p-5 sm:p-6 space-y-5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-sm">{data.previewTitle}</p>
                    <Badge className="bg-primary/12 text-primary border border-primary/20 text-[11px]">
                      {data.previewBadge}
                    </Badge>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    {data.stats.map((st) => (
                      <div
                        key={st.label}
                        className="rounded-xl border bg-card p-3.5 space-y-2"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">{st.label}</span>
                          <span className="font-bold tabular-nums">{st.value}</span>
                        </div>
                        <Progress value={st.bar} />
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2.5">
                    {data.rows.map((r) => (
                      <div
                        key={r.label}
                        className="flex items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3 text-xs"
                      >
                        <span className="flex items-center gap-2.5 font-semibold">
                          <span className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <r.icon className="size-3.5" />
                          </span>
                          {r.label}
                        </span>
                        <span className="text-muted-foreground text-right">{r.meta}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>
        ),
      )}
    </Tabs>
  );
}
