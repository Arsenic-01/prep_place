"use client";

import * as React from "react";
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionValue,
  useSpring,
} from "framer-motion";
import {
  Award,
  BarChart3,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  Database,
  FileText,
  GraduationCap,
  Layers,
  PlayCircle,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Users,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "cn";

const EASE = [0.22, 1, 0.36, 1] as const;

export function FadeUp({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.55, delay, ease: EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function HeroReveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay, ease: EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerGrid({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: "some" }}
      variants={{
        hidden: {},
        visible: {
          transition: { staggerChildren: 0.07 },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 20, scale: 0.985 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.48, ease: EASE },
        },
      }}
      whileHover={{ y: -3, transition: { duration: 0.2, ease: "easeOut" } }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedCounter({
  target,
  suffix = "",
}: {
  target: number;
  suffix?: string;
}) {
  const ref = React.useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, amount: "some" });
  const raw = useMotionValue(0);
  const spring = useSpring(raw, { stiffness: 70, damping: 18 });
  const [display, setDisplay] = React.useState(0);

  React.useEffect(() => {
    if (inView) raw.set(target);
  }, [inView, raw, target]);

  React.useEffect(() => {
    return spring.on("change", (latest) => {
      setDisplay(Math.round(latest));
    });
  }, [spring]);

  return (
    <span ref={ref} className="tabular-nums">
      {display}
      {suffix}
    </span>
  );
}

const PIPELINE_STEPS = [
  {
    id: "post",
    step: "01",
    short: "Post Job",
    badge: "Recruiter",
    url: "prepplace / recruiter / jobs / new",
    heading: "SDE I — Full Stack",
    sub: "Acme Technologies · ₹12,00,000 / yr",
    status: "Pending TPO Review",
    rows: [
      { label: "Min CGPA", value: "7.50", ok: true },
      { label: "10th / 12th", value: "75% / 75%", ok: true },
      { label: "Max Backlogs", value: "0 active", ok: true },
      { label: "Required Skills", value: "PostgreSQL · React · Docker", ok: true },
    ],
    footer: "JD auto-fill populated criteria and 3 hiring rounds.",
    progress: 25,
  },
  {
    id: "approve",
    step: "02",
    short: "Approval",
    badge: "Placement Cell",
    url: "prepplace / admin / jobs",
    heading: "Listing Review",
    sub: "Checked before students can apply",
    status: "Approved & Live",
    rows: [
      { label: "Eligibility Rules", value: "Verified", ok: true },
      { label: "Branches Allowed", value: "CSE, IT", ok: true },
      { label: "Package Policy", value: "Equal or higher CTC", ok: true },
      { label: "Student Visibility", value: "Published", ok: true },
    ],
    footer: "Only approved openings appear to students.",
    progress: 50,
  },
  {
    id: "match",
    step: "03",
    short: "Match & Prep",
    badge: "Student",
    url: "prepplace / student / jobs / 7",
    heading: "Eligibility & Study Plan",
    sub: "Skill gaps paired with live YouTube lectures",
    status: "Qualified · 84% Match",
    rows: [
      { label: "Academic Cutoffs", value: "Guaranteed base shortlist", ok: true },
      { label: "Grades + Projects", value: "Ranked highest (Tier 1)", ok: true },
      { label: "Borderline 10th/12th", value: "Fair-chance project review", ok: true },
      { label: "Skill Gaps", value: "Mapped to live lectures", ok: true },
    ],
    footer: "What-if simulator shows shortlist odds before applying.",
    progress: 75,
  },
  {
    id: "offer",
    step: "04",
    short: "Rounds & Offer",
    badge: "Hiring Progress",
    url: "prepplace / student / applications",
    heading: "Multi-Round Progress",
    sub: "Every status change is recorded automatically",
    status: "Offer Accepted",
    rows: [
      { label: "Round 1 — OA", value: "Pass · 88 / 100", ok: true },
      { label: "Round 2 — Technical", value: "Pass · 85 / 100", ok: true },
      { label: "Round 3 — HR", value: "Pass", ok: true },
      { label: "Offer Issued", value: "₹12,00,000 / yr", ok: true },
    ],
    footer: "Accepting an offer updates your status and history together.",
    progress: 100,
  },
] as const;

export function LivePipelinePreview() {
  const [activeIdx, setActiveIdx] = React.useState(0);
  const [paused, setPaused] = React.useState(false);

  React.useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % PIPELINE_STEPS.length);
    }, 4200);
    return () => clearInterval(timer);
  }, [paused]);

  const active = PIPELINE_STEPS[activeIdx];

  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.7, delay: 0.15, ease: EASE }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative"
    >
      <div className="pointer-events-none absolute -inset-4 rounded-[2rem] bg-gradient-to-tr from-primary/14 via-transparent to-violet-500/12 blur-2xl" />

      <div className="relative surface-elevated rounded-3xl overflow-hidden">
        {/* Window chrome */}
        <div className="flex items-center justify-between gap-2 px-5 py-3 border-b border-border/70 bg-muted/40">
          <div className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-rose-400/75" />
            <span className="size-2.5 rounded-full bg-amber-400/75" />
            <span className="size-2.5 rounded-full bg-emerald-400/75" />
          </div>
          <span className="font-mono text-[10px] text-muted-foreground truncate">
            {active.url}
          </span>
          <Badge variant="outline" className="text-[10px] h-5 px-2 font-mono shrink-0">
            {active.step}/04
          </Badge>
        </div>

        {/* Interactive step selector */}
        <div className="grid grid-cols-4 gap-1 p-2 border-b border-border/60 bg-muted/20">
          {PIPELINE_STEPS.map((s, idx) => {
            const isActive = idx === activeIdx;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={cn(
                  "relative rounded-lg px-2 py-2 text-[11px] font-medium transition-colors cursor-pointer",
                  isActive
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="hero-pipeline-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-background border border-border/80 shadow-xs"
                  />
                )}
                <span className="relative z-10 flex flex-col items-center gap-0.5 leading-tight">
                  <span className="font-mono text-[9px] text-primary">
                    {s.step}
                  </span>
                  <span className="truncate max-w-full">{s.short}</span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Animated content body */}
        <div className="p-5 sm:p-6 min-h-[300px] flex flex-col justify-between gap-5">
          <AnimatePresence mode="wait">
            <motion.div
              key={active.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: EASE }}
              className="space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Badge variant="secondary" className="text-[10px] mb-1.5">
                    {active.badge}
                  </Badge>
                  <h3 className="text-lg font-bold tracking-tight">
                    {active.heading}
                  </h3>
                  <p className="text-xs text-muted-foreground">{active.sub}</p>
                </div>
                <Badge
                  className={cn(
                    "shrink-0 text-[10px] border",
                    activeIdx === 3 || activeIdx === 1
                      ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                      : "bg-primary/10 text-primary border-primary/20",
                  )}
                >
                  {active.status}
                </Badge>
              </div>

              <div className="space-y-2">
                {active.rows.map((r, rIdx) => (
                  <motion.div
                    key={r.label}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: rIdx * 0.045, duration: 0.25 }}
                    className="flex items-center justify-between gap-3 rounded-xl border bg-muted/25 px-3.5 py-2.5 text-xs"
                  >
                    <span className="flex items-center gap-2 font-medium">
                      {r.ok ? (
                        <CheckCircle2 className="size-3.5 text-emerald-500 shrink-0" />
                      ) : (
                        <Clock className="size-3.5 text-amber-500 shrink-0" />
                      )}
                      {r.label}
                    </span>
                    <span className="font-mono text-[11px] text-muted-foreground text-right">
                      {r.value}
                    </span>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="space-y-2 pt-1">
            <Progress value={active.progress} className="h-1.5" />
            <p className="text-[11px] text-muted-foreground flex items-center justify-between gap-2">
              <span>{active.footer}</span>
              <span className="font-mono text-[10px] shrink-0">
                {paused ? "Paused" : "Auto"}
              </span>
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

const ROLES = [
  {
    key: "student",
    label: "Student",
    roleCode: "Student Workspace",
    icon: GraduationCap,
    route: "/dashboard/student",
    summary:
      "Manage academic marks, upload a resume to extract skills and projects, check eligible openings, prepare for skill gaps with live YouTube lectures, and track every interview round.",
    highlights: [
      { icon: FileText, text: "Resume OCR imports skills & projects cleanly" },
      { icon: SlidersHorizontal, text: "What-if shortlist probability simulator" },
      { icon: PlayCircle, text: "Live YouTube lecture search per skill gap" },
      { icon: Award, text: "Round-by-round progress, offers & status log" },
    ],
    metrics: [
      { k: "Focus", v: "Prep & Apply" },
      { k: "Tracking", v: "Every round" },
      { k: "Offers", v: "In-app" },
    ],
  },
  {
    key: "recruiter",
    label: "Recruiter",
    roleCode: "Recruiter Workspace",
    icon: Briefcase,
    route: "/dashboard/recruiter",
    summary:
      "Create job openings with quick JD fill, set academic and skill cutoffs, define interview rounds, update applicant outcomes, issue offers, and export CSV shortlists.",
    highlights: [
      { icon: FileText, text: "Paste a job description to fill criteria & rounds" },
      { icon: Layers, text: "Suggested skills update as you type" },
      { icon: CheckCircle2, text: "Schedule future interviews, scores & feedback" },
      { icon: Users, text: "Hiring funnel snapshot & CSV export" },
    ],
    metrics: [
      { k: "Focus", v: "Hiring" },
      { k: "Exports", v: "CSV ready" },
      { k: "Listing", v: "Verified" },
    ],
  },
  {
    key: "tpo",
    label: "Placement Cell",
    roleCode: "Placement Team",
    icon: Building2,
    route: "/dashboard/admin",
    summary:
      "Review recruiter job listings, update campus placement rules anytime, schedule drives, inspect branch outcomes, and plan high-impact student workshops.",
    highlights: [
      { icon: ShieldCheck, text: "Approve or reject listings with review notes" },
      { icon: Shield, text: "Editable package upgrade rules & offer caps" },
      { icon: BarChart3, text: "Skill-gap cohorts & workshop recommendations" },
      { icon: Users, text: "Full student roster & CSV export" },
    ],
    metrics: [
      { k: "Focus", v: "Governance" },
      { k: "Reports", v: "Branch-wise" },
      { k: "Policy", v: "Configurable" },
    ],
  },
  {
    key: "super",
    label: "Admin",
    roleCode: "Administration",
    icon: Database,
    route: "/dashboard/superadmin",
    summary:
      "Manage user accounts, role assignments, student records, companies, job listings, branches, skills, drives, and question bank moderation from one place.",
    highlights: [
      { icon: Users, text: "Create, edit, or remove users and roles" },
      { icon: Briefcase, text: "Manage any company or job listing" },
      { icon: Building2, text: "Link recruiters to partner companies" },
      { icon: Database, text: "Maintain branches, skills & drives" },
    ],
    metrics: [
      { k: "Focus", v: "Management" },
      { k: "Access", v: "All records" },
      { k: "Oversight", v: "Full" },
    ],
  },
] as const;

export function AnimatedRoleSwitcher() {
  const [selected, setSelected] = React.useState<string>("student");
  const current = ROLES.find((r) => r.key === selected) ?? ROLES[0];

  return (
    <div className="space-y-8">
      {/* Shared layoutId pill tabs */}
      <div className="flex justify-center">
        <div className="inline-flex flex-wrap justify-center gap-1 rounded-2xl border border-border/80 bg-muted/50 p-1.5 backdrop-blur-sm">
          {ROLES.map((r) => {
            const active = r.key === selected;
            return (
              <button
                key={r.key}
                type="button"
                onClick={() => setSelected(r.key)}
                className={cn(
                  "relative flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors cursor-pointer",
                  active
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="portal-switcher-pill"
                    transition={{ type: "spring", stiffness: 400, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-background border border-border/80 shadow-sm"
                  />
                )}
                <r.icon className="relative z-10 size-4 text-primary" />
                <span className="relative z-10">{r.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Animated role panel */}
      <AnimatePresence mode="wait">
        <motion.div
          key={current.key}
          initial={{ opacity: 0, y: 14, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.99 }}
          transition={{ duration: 0.3, ease: EASE }}
          className="surface-elevated rounded-3xl p-6 sm:p-10 grid gap-8 lg:grid-cols-12 items-center"
        >
          <div className="lg:col-span-6 space-y-5">
            <div className="flex items-center gap-2.5 flex-wrap">
              <Badge variant="outline" className="font-mono text-[11px]">
                {current.roleCode}
              </Badge>
              <span className="font-mono text-[11px] text-muted-foreground">
                {current.route}
              </span>
            </div>

            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight">
              {current.label} Portal
            </h3>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              {current.summary}
            </p>

            <div className="grid grid-cols-3 gap-3 pt-2">
              {current.metrics.map((m) => (
                <div
                  key={m.k}
                  className="rounded-xl border bg-muted/30 px-3 py-2.5"
                >
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    {m.k}
                  </p>
                  <p className="font-mono text-xs font-semibold mt-0.5 truncate">
                    {m.v}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 grid gap-3 sm:grid-cols-2">
            {current.highlights.map((h, i) => (
              <motion.div
                key={h.text}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.055, duration: 0.3, ease: EASE }}
                className="rounded-2xl border bg-muted/25 p-4 space-y-2.5 hover:border-primary/35 transition-colors"
              >
                <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <h.icon className="size-4" />
                </div>
                <p className="text-sm font-medium leading-snug">{h.text}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
