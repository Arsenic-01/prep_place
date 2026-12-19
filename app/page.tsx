import { Suspense } from "react";
import Link from "next/link";
import {
  BarChart3,
  BookOpen,
  FileText,
  Layers,
  MessageSquareText,
  PlayCircle,
  ShieldCheck,
} from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import {
  AuthHeroCta,
  AuthNavActions,
  AuthNavSkeleton,
} from "@/components/landing/auth-nav-actions";
import {
  AnimatedCounter,
  AnimatedRoleSwitcher,
  FadeUp,
  HeroReveal,
  LivePipelinePreview,
  StaggerCard,
  StaggerGrid,
} from "@/components/landing/motion-primitives";
import { cn } from "cn";

const FEATURES = [
  {
    icon: ShieldCheck,
    title: "Fair-Chance Eligibility",
    desc: "Deterministic cutoffs guarantee Round 1 shortlisting, top priority goes to students with strong grades and projects, and capable builders who missed an earlier school-mark cutoff still get a fair review.",
  },
  {
    icon: Layers,
    title: "Round-by-Round Tracking",
    desc: "Follow every candidate from application through online tests, technical interviews, and HR rounds, with scores, feedback, and a full status log.",
  },
  {
    icon: PlayCircle,
    title: "Targeted Study Plan",
    desc: "Compares each student's skills and projects against open roles and surfaces relevant YouTube lectures for the exact topics they need to strengthen.",
  },
  {
    icon: FileText,
    title: "Resume & JD Parsing",
    desc: "Students can upload a resume to populate skills and projects. Recruiters can paste a job description to fill criteria and rounds faster.",
  },
  {
    icon: BarChart3,
    title: "Batch Analytics & Workshops",
    desc: "Helps the placement cell see missing skills across cohorts, track branch-wise placement numbers, and plan the most useful workshops.",
  },
  {
    icon: MessageSquareText,
    title: "Interview Question Bank",
    desc: "Students can share real online test, technical, and HR questions from past drives, organized by company and difficulty.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col overflow-x-clip">
      {/* Header */}
      <header className="sticky top-0 z-50 glass-header">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 gap-4">
          <Link href="/" className="flex items-center gap-2.5 group shrink-0">
            <img
              src="/prepplace-icon.png"
              alt="PrepPlace"
              className="size-8 rounded-lg object-contain transition-transform duration-200 group-hover:scale-105"
            />
            <span className="font-bold tracking-tight text-base">
              PrepPlace
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1 rounded-full border border-border/70 bg-muted/40 p-1 text-xs font-medium text-muted-foreground">
            <a
              href="#features"
              className="rounded-full px-3.5 py-1.5 hover:bg-background hover:text-foreground transition-colors"
            >
              Features
            </a>
            <a
              href="#portals"
              className="rounded-full px-3.5 py-1.5 hover:bg-background hover:text-foreground transition-colors"
            >
              Portals
            </a>
            <a
              href="#how-it-works"
              className="rounded-full px-3.5 py-1.5 hover:bg-background hover:text-foreground transition-colors"
            >
              How it works
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle />
            <Suspense fallback={<AuthNavSkeleton />}>
              <AuthNavActions />
            </Suspense>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative border-b border-border/60 overflow-hidden">
          <div className="bg-grid-pattern absolute inset-0 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_0%,#000_55%,transparent_100%)]" />
          <div className="animate-slow-drift pointer-events-none absolute -top-36 left-[12%] h-[420px] w-[520px] rounded-full bg-primary/12 blur-3xl" />
          <div className="animate-slow-drift-delayed pointer-events-none absolute top-12 right-[6%] h-[360px] w-[420px] rounded-full bg-violet-500/10 blur-3xl" />

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-16 pb-20 lg:pt-24 lg:pb-28 grid gap-12 lg:grid-cols-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <HeroReveal delay={0}>
                <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                  Campus Placements &amp; Preparation
                </p>
              </HeroReveal>

              <HeroReveal delay={0.07}>
                <h1 className="text-4xl sm:text-5xl lg:text-[3.4rem] font-bold tracking-tight leading-[1.06]">
                  Campus hiring,{" "}
                  <span className="text-primary">finally organized</span>.
                </h1>
              </HeroReveal>

              <HeroReveal delay={0.14}>
                <p className="text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed">
                  One place for students, recruiters, and the college placement
                  cell to run drives, shortlist fairly on both grades and real
                  projects, track every interview round, and prepare for skill
                  gaps.
                </p>
              </HeroReveal>

              <HeroReveal delay={0.21}>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Suspense
                    fallback={
                      <div className="h-11 w-44 rounded-full bg-muted animate-pulse" />
                    }
                  >
                    <AuthHeroCta />
                  </Suspense>
                  <a
                    href="#portals"
                    className={cn(
                      buttonVariants({ variant: "outline", size: "lg" }),
                      "h-11 rounded-full px-6 bg-background/70 backdrop-blur-sm",
                    )}
                  >
                    See how it works
                  </a>
                </div>
              </HeroReveal>

              <HeroReveal delay={0.28}>
                <div className="grid grid-cols-3 gap-6 pt-7 border-t border-border/70 max-w-md">
                  <div>
                    <p className="text-2xl sm:text-3xl font-bold tracking-tight">
                      <AnimatedCounter target={4} />
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Dedicated portals
                    </p>
                  </div>
                  <div>
                    <p className="text-2xl sm:text-3xl font-bold tracking-tight">
                      Fair
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Grades + projects ranking
                    </p>
                  </div>
                  <div>
                    <p className="text-2xl sm:text-3xl font-bold tracking-tight">
                      Live
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Round &amp; prep updates
                    </p>
                  </div>
                </div>
              </HeroReveal>
            </div>

            <div className="lg:col-span-6">
              <LivePipelinePreview />
            </div>
          </div>
        </section>

        {/* Features */}
        <section
          id="features"
          className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 lg:py-24 space-y-12"
        >
          <FadeUp className="max-w-2xl space-y-3 mx-auto text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">
              Features
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Everything a placement season actually needs
            </h2>
            <p className="text-muted-foreground">
              Replace scattered spreadsheets, group chats, and guesswork with
              clear workflows for every role.
            </p>
          </FadeUp>

          <StaggerGrid className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <StaggerCard
                key={f.title}
                className="spotlight-card rounded-2xl p-6 space-y-4"
              >
                <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
                  <f.icon className="size-5" />
                </div>
                <div className="space-y-2">
                  <h3 className="font-bold text-base tracking-tight">
                    {f.title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {f.desc}
                  </p>
                </div>
              </StaggerCard>
            ))}
          </StaggerGrid>
        </section>

        {/* Portals */}
        <section
          id="portals"
          className="border-y border-border/60 bg-muted/25 py-20 lg:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
            <FadeUp className="text-center max-w-2xl mx-auto space-y-3">
              <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                Portals
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
                Designed for everyone involved
              </h2>
              <p className="text-muted-foreground">
                Each account opens directly to the tools and views built for
                that role.
              </p>
            </FadeUp>

            <FadeUp delay={0.1}>
              <AnimatedRoleSwitcher />
            </FadeUp>
          </div>
        </section>

        {/* How it works */}
        <section
          id="how-it-works"
          className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 lg:py-24 space-y-12"
        >
          <FadeUp className="text-center max-w-2xl mx-auto space-y-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">
              How it works
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              From posting to accepted offer
            </h2>
          </FadeUp>

          <StaggerGrid className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: "1",
                title: "Post a role",
                desc: "Recruiters publish openings with marks cutoffs, eligible branches, skills, and rounds.",
              },
              {
                step: "2",
                title: "Verify & publish",
                desc: "The placement cell reviews the details and approves valid drives for students.",
              },
              {
                step: "3",
                title: "Prepare & apply",
                desc: "Students check where they qualify, close missing skill gaps, and submit applications.",
              },
              {
                step: "4",
                title: "Track & hire",
                desc: "Recruiters run rounds, record scores and feedback, and send offers directly.",
              },
            ].map((item) => (
              <StaggerCard
                key={item.step}
                className="spotlight-card rounded-2xl p-6 space-y-3"
              >
                <div className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold">
                  {item.step}
                </div>
                <h3 className="font-bold text-base tracking-tight">
                  {item.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {item.desc}
                </p>
              </StaggerCard>
            ))}
          </StaggerGrid>
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-20">
          <FadeUp>
            <div className="surface-elevated rounded-3xl p-8 sm:p-12 flex flex-col md:flex-row md:items-center justify-between gap-6 bg-gradient-to-br from-primary/6 via-card to-violet-500/6">
              <div className="space-y-2 max-w-xl">
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                  Ready to get started?
                </h2>
                <p className="text-sm text-muted-foreground">
                  Sign in with your college or recruiter account to access your
                  portal.
                </p>
              </div>
              <Suspense
                fallback={
                  <div className="h-11 w-44 rounded-full bg-muted animate-pulse" />
                }
              >
                <AuthHeroCta />
              </Suspense>
            </div>
          </FadeUp>
        </section>
      </main>

      {/* Clean Footer */}
      <footer className="border-t border-border/70 py-8 bg-background">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <Link href="/" className="flex items-center gap-2 font-semibold text-foreground">
            <img
              src="/prepplace-icon.png"
              alt="PrepPlace"
              className="size-6 rounded-md object-contain"
            />
            PrepPlace
          </Link>
          <div className="flex items-center gap-6">
            <a
              href="#features"
              className="hover:text-foreground transition-colors"
            >
              Features
            </a>
            <a
              href="#portals"
              className="hover:text-foreground transition-colors"
            >
              Portals
            </a>
            <a
              href="#how-it-works"
              className="hover:text-foreground transition-colors"
            >
              How it works
            </a>
            <Link
              href="/login"
              className="hover:text-foreground transition-colors"
            >
              Log in
            </Link>
          </div>
          <p>© 2026 PrepPlace</p>
        </div>
      </footer>
    </div>
  );
}
