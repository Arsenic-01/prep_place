"use client";

import { useMemo, useState } from "react";
import { SlidersHorizontal, TrendingUp, TrendingDown } from "lucide-react";

import { predictShortlistProbabilityLocal } from "@/lib/shortlist-model";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export function WhatIfSimulator({
  initialCgpa,
  tenthPct,
  twelfthPct,
  initialBacklogs,
  initialProjects,
  hasResume,
  minCgpa,
  minTenthPct,
  minTwelfthPct,
  maxBacklogs,
  initialMandatoryPct,
  initialPreferredPct,
}: {
  initialCgpa: number | null;
  tenthPct: number | null;
  twelfthPct: number | null;
  initialBacklogs: number;
  initialProjects: number;
  hasResume: boolean;
  minCgpa: number | null;
  minTenthPct: number | null;
  minTwelfthPct: number | null;
  maxBacklogs: number | null;
  initialMandatoryPct: number;
  initialPreferredPct: number;
}) {
  const [cgpa, setCgpa] = useState(initialCgpa ?? 7.5);
  const [mandatoryPct, setMandatoryPct] = useState(initialMandatoryPct);
  const [preferredPct, setPreferredPct] = useState(initialPreferredPct);
  const [projects, setProjects] = useState(initialProjects);

  const baseline = useMemo(
    () =>
      predictShortlistProbabilityLocal({
        cgpa: initialCgpa,
        tenthPct,
        twelfthPct,
        backlogs: initialBacklogs,
        projectCount: initialProjects,
        hasResume,
        minCgpa,
        minTenthPct,
        minTwelfthPct,
        maxBacklogs,
        mandatoryCoveragePct: initialMandatoryPct,
        preferredCoveragePct: initialPreferredPct,
      }),
    [
      initialCgpa,
      tenthPct,
      twelfthPct,
      initialBacklogs,
      initialProjects,
      hasResume,
      minCgpa,
      minTenthPct,
      minTwelfthPct,
      maxBacklogs,
      initialMandatoryPct,
      initialPreferredPct,
    ],
  );

  const simulated = useMemo(
    () =>
      predictShortlistProbabilityLocal({
        cgpa,
        tenthPct,
        twelfthPct,
        backlogs: initialBacklogs,
        projectCount: projects,
        hasResume,
        minCgpa,
        minTenthPct,
        minTwelfthPct,
        maxBacklogs,
        mandatoryCoveragePct: mandatoryPct,
        preferredCoveragePct: preferredPct,
      }),
    [
      cgpa,
      tenthPct,
      twelfthPct,
      initialBacklogs,
      projects,
      hasResume,
      minCgpa,
      minTenthPct,
      minTwelfthPct,
      maxBacklogs,
      mandatoryPct,
      preferredPct,
    ],
  );

  const delta = simulated.probability - baseline.probability;

  return (
    <Card className="surface-elevated rounded-2xl">
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-lg flex items-center gap-2">
              <SlidersHorizontal className="size-4 text-primary" />
              Shortlist Probability &amp; What-If Simulator
            </CardTitle>
            <CardDescription className="mt-1">
              Calibrated logistic scoring with additive feature contributions
              (adjust sliders to test improvements).
            </CardDescription>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="text-3xl font-bold tabular-nums">
              {simulated.probability}%
            </span>
            <div className="flex flex-col items-start gap-0.5">
              <Badge
                variant={
                  simulated.probability >= 75
                    ? "default"
                    : simulated.probability >= 50
                      ? "secondary"
                      : "outline"
                }
              >
                {simulated.band}
              </Badge>
              {delta !== 0 && (
                <span
                  className={`text-[11px] font-semibold flex items-center gap-0.5 ${
                    delta > 0
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-destructive"
                  }`}
                >
                  {delta > 0 ? (
                    <TrendingUp className="size-3" />
                  ) : (
                    <TrendingDown className="size-3" />
                  )}
                  {delta > 0 ? `+${delta}%` : `${delta}%`} vs current
                </span>
              )}
            </div>
          </div>
        </div>
      </CardHeader>

      <Separator />

      <CardContent className="pt-5 grid gap-6 lg:grid-cols-12">
        {/* Sliders */}
        <div className="lg:col-span-6 space-y-4">
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <label className="font-medium">Mandatory Skill Coverage</label>
              <span className="font-mono font-semibold">{mandatoryPct}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={10}
              value={mandatoryPct}
              onChange={(e) => setMandatoryPct(Number(e.target.value))}
              className="w-full accent-primary cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <label className="font-medium">Preferred Skill Coverage</label>
              <span className="font-mono font-semibold">{preferredPct}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={10}
              value={preferredPct}
              onChange={(e) => setPreferredPct(Number(e.target.value))}
              className="w-full accent-primary cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <label className="font-medium">CGPA</label>
              <span className="font-mono font-semibold">{cgpa.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={5}
              max={10}
              step={0.1}
              value={cgpa}
              onChange={(e) => setCgpa(Number(e.target.value))}
              className="w-full accent-primary cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <label className="font-medium">Relevant Projects</label>
              <span className="font-mono font-semibold">{projects}</span>
            </div>
            <input
              type="range"
              min={0}
              max={6}
              step={1}
              value={projects}
              onChange={(e) => setProjects(Number(e.target.value))}
              className="w-full accent-primary cursor-pointer"
            />
          </div>

          <div className="pt-1">
            <Progress value={simulated.probability} />
          </div>
        </div>

        {/* Factor Attributions */}
        <div className="lg:col-span-6 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
            Factor Contributions (base rate {simulated.baseRate}%)
          </p>
          {simulated.contributions.slice(0, 6).map((c) => (
            <div
              key={c.label}
              className="rounded-lg border bg-muted/25 px-3 py-2 flex items-center justify-between gap-3 text-xs"
            >
              <div className="min-w-0">
                <p className="font-semibold truncate">{c.label}</p>
                <p className="text-[11px] text-muted-foreground truncate">
                  {c.detail}
                </p>
              </div>
              <Badge
                variant={
                  c.impactPct > 0
                    ? "secondary"
                    : c.impactPct < 0
                      ? "destructive"
                      : "outline"
                }
                className="font-mono shrink-0"
              >
                {c.impactPct > 0 ? `+${c.impactPct}%` : `${c.impactPct}%`}
              </Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
