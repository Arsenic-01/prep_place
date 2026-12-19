"use client";

import { motion } from "framer-motion";
import {
  Briefcase,
  Building2,
  Database,
  GraduationCap,
} from "lucide-react";

const EASE = [0.22, 1, 0.36, 1] as const;

const ROLE_CARDS = [
  {
    icon: GraduationCap,
    title: "Student",
    desc: "Check eligible drives, build your profile, and track every round.",
  },
  {
    icon: Briefcase,
    title: "Recruiter",
    desc: "Post roles, shortlist candidates, schedule rounds, and send offers.",
  },
  {
    icon: Building2,
    title: "Placement Cell",
    desc: "Review job listings, set campus policy, and monitor outcomes.",
  },
  {
    icon: Database,
    title: "Administrator",
    desc: "Manage accounts, companies, job records, and reference data.",
  },
];

export function AuthBrandShowcase() {
  return (
    <div className="relative mx-auto w-full space-y-7 max-w-lg">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: EASE }}
        className="space-y-3"
      >
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">
          One sign-in
        </p>
        <h2 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
          Everything for your placement season, in one place.
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Sign in once and you will be taken straight to the workspace for your
          account.
        </p>
      </motion.div>

      <div className="grid gap-3 sm:grid-cols-2">
        {ROLE_CARDS.map((card, i) => (
          <motion.div
            key={card.title}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 + i * 0.06, duration: 0.45, ease: EASE }}
            whileHover={{ y: -2, transition: { duration: 0.18 } }}
            className="rounded-2xl border border-border/80 bg-background/70 backdrop-blur-md p-4 space-y-2 shadow-xs hover:border-primary/40 transition-colors"
          >
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <card.icon className="size-4" />
            </div>
            <div>
              <p className="font-semibold text-sm">{card.title}</p>
              <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                {card.desc}
              </p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
