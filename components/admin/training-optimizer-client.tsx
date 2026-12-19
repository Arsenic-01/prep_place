"use client";

import * as React from "react";
import { Download, Loader2, SlidersHorizontal, TrendingUp, Users } from "lucide-react";

import { runWorkshopOptimizerAction } from "@/actions/admin.actions";
import type { InstitutionalOptimizationResult } from "@/lib/cohort-optimizer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export function TrainingOptimizerClient({
  initialResult,
}: {
  initialResult: InstitutionalOptimizationResult;
}) {
  const [result, setResult] = React.useState(initialResult);
  const [maxWorkshops, setMaxWorkshops] = React.useState(
    initialResult.config.maxWorkshops,
  );
  const [budgetInr, setBudgetInr] = React.useState(
    initialResult.config.trainingBudgetInr,
  );
  const [maxHours, setMaxHours] = React.useState(
    initialResult.config.maxTotalHours,
  );
  const [seatCapacity, setSeatCapacity] = React.useState(
    initialResult.config.seatCapacityPerWorkshop,
  );
  const [running, setRunning] = React.useState(false);

  async function handleRun(e: React.FormEvent) {
    e.preventDefault();
    setRunning(true);
    try {
      const next = await runWorkshopOptimizerAction({
        maxWorkshops: Math.max(1, Math.min(10, Number(maxWorkshops) || 4)),
        trainingBudgetInr: Math.max(0, Number(budgetInr) || 40000),
        maxTotalHours: Math.max(6, Number(maxHours) || 24),
        seatCapacityPerWorkshop: Math.max(1, Number(seatCapacity) || 30),
        prioritizeZeroEligible: true,
      });
      setResult(next);
    } finally {
      setRunning(false);
    }
  }

  function exportCsv() {
    const headers = [
      "Workshop Skill",
      "Duration (h)",
      "Cost (INR)",
      "Seat Capacity",
      "Enrolled Students",
      "Utilization (%)",
      "Students Gaining Eligibility",
      "Zero-to-Positive Recovered",
      "Additional Eligible Pairs",
    ];
    const rows = result.selectedWorkshops.map((w) => [
      w.skillName,
      w.durationHours,
      w.costInr,
      w.seatCapacity,
      w.enrolledStudentIds.length,
      w.utilizationPct,
      w.studentsGainingEligibility,
      w.zeroToPositiveCount,
      w.additionalEligiblePairs,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "training-optimization-plan.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const maxAlgoGain = Math.max(
    1,
    ...result.algorithmComparison.map((a) => a.additionalEligiblePairs),
  );

  return (
    <Card className="surface-elevated rounded-2xl">
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-lg flex items-center gap-2">
              <SlidersHorizontal className="size-4 text-primary" />
              Training Optimization (Constraint-Based Eligibility)
            </CardTitle>
            <CardDescription>
              Selects complementary workshops under budget, duration, and seat
              capacity to maximize unique students gaining eligibility.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={exportCsv}
            disabled={result.selectedWorkshops.length === 0}
          >
            <Download className="size-3.5 mr-1.5" /> Export CSV
          </Button>
        </div>
      </CardHeader>
      <Separator />
      <CardContent className="pt-5 space-y-6">
        {/* Controls */}
        <form
          onSubmit={handleRun}
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 items-end"
        >
          <div className="space-y-1">
            <Label className="text-xs">Max workshops</Label>
            <Input
              type="number"
              min={1}
              max={10}
              value={maxWorkshops}
              onChange={(e) => setMaxWorkshops(Number(e.target.value))}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Training budget (₹)</Label>
            <Input
              type="number"
              min={0}
              step={4000}
              value={budgetInr}
              onChange={(e) => setBudgetInr(Number(e.target.value))}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Max total hours</Label>
            <Input
              type="number"
              min={6}
              step={6}
              value={maxHours}
              onChange={(e) => setMaxHours(Number(e.target.value))}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Seats / workshop</Label>
            <Input
              type="number"
              min={1}
              value={seatCapacity}
              onChange={(e) => setSeatCapacity(Number(e.target.value))}
            />
          </div>
          <Button type="submit" disabled={running}>
            {running ? (
              <>
                <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                Running...
              </>
            ) : (
              "Re-optimize"
            )}
          </Button>
        </form>

        {/* Before vs After Summary */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-sm">
          <div className="rounded-xl border bg-muted/25 p-3.5">
            <p className="text-xs text-muted-foreground">Eligible Students (Before → After)</p>
            <p className="text-xl font-bold tabular-nums mt-0.5">
              {result.beforeEligibleStudents} → {result.afterEligibleStudents}
            </p>
          </div>
          <div className="rounded-xl border bg-emerald-500/[0.05] border-emerald-500/25 p-3.5">
            <p className="text-xs text-emerald-700 dark:text-emerald-400">Zero-to-Positive Recovered</p>
            <p className="text-xl font-bold tabular-nums mt-0.5 text-emerald-700 dark:text-emerald-400">
              +{result.zeroToPositiveRecovered}
            </p>
          </div>
          <div className="rounded-xl border bg-muted/25 p-3.5">
            <p className="text-xs text-muted-foreground">New (Student, Job) Pairs</p>
            <p className="text-xl font-bold tabular-nums mt-0.5">
              +{result.additionalEligiblePairs}
            </p>
          </div>
          <div className="rounded-xl border bg-muted/25 p-3.5">
            <p className="text-xs text-muted-foreground">Budget / Hours Used</p>
            <p className="text-xl font-bold tabular-nums mt-0.5">
              ₹{result.totalCostInr.toLocaleString()} · {result.totalHours}h
            </p>
          </div>
        </div>

        {/* Recommended Workshops */}
        {result.selectedWorkshops.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-sm font-semibold flex items-center gap-1.5">
              <TrendingUp className="size-4 text-primary" />
              Selected Workshop Plan ({result.selectedWorkshops.length})
            </h3>
            <div className="grid gap-3 md:grid-cols-2">
              {result.selectedWorkshops.map((w) => (
                <div
                  key={w.skillName}
                  className="rounded-xl border bg-card p-4 space-y-2.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-sm">{w.skillName} Workshop</p>
                      <p className="text-muted-foreground">
                        {w.durationHours}h · ₹{w.costInr.toLocaleString()} ·{" "}
                        {w.enrolledStudentIds.length}/{w.seatCapacity} seats ({w.utilizationPct}%)
                      </p>
                    </div>
                    <Badge variant="secondary">
                      +{w.additionalEligiblePairs} pairs
                    </Badge>
                  </div>
                  <Progress value={w.utilizationPct} />
                  <p className="text-muted-foreground">
                    Helps <strong>{w.studentsGainingEligibility}</strong> student(s) ·{" "}
                    <strong>{w.zeroToPositiveCount}</strong> moved from 0 → eligible
                  </p>
                  {w.enrolledStudentNames.length > 0 && (
                    <p className="text-[11px] text-muted-foreground truncate">
                      Priority seats: {w.enrolledStudentNames.slice(0, 6).join(", ")}
                      {w.enrolledStudentNames.length > 6
                        ? ` +${w.enrolledStudentNames.length - 6} more`
                        : ""}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Algorithm Comparison Chart & Table */}
        {result.algorithmComparison.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-sm font-semibold">
              Algorithm Comparison (Same Constraints &amp; Seat Capacity)
            </h3>
            <div className="rounded-xl border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Algorithm</TableHead>
                    <TableHead>Students Gaining</TableHead>
                    <TableHead>0→+ Recovery</TableHead>
                    <TableHead>New Pairs</TableHead>
                    <TableHead>Branch Disparity</TableHead>
                    <TableHead>Time (ms)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {result.algorithmComparison.map((row) => (
                    <TableRow key={row.algorithm}>
                      <TableCell className="text-xs font-medium space-y-1">
                        <div>{row.algorithm}</div>
                        <div className="h-1.5 w-36 rounded-full bg-muted overflow-hidden">
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{
                              width: `${Math.round((row.additionalEligiblePairs / maxAlgoGain) * 100)}%`,
                            }}
                          />
                        </div>
                      </TableCell>
                      <TableCell className="text-xs tabular-nums font-semibold">
                        {row.studentsGainingEligibility}
                      </TableCell>
                      <TableCell className="text-xs tabular-nums">
                        {row.zeroToPositiveStudents}
                      </TableCell>
                      <TableCell className="text-xs tabular-nums">
                        +{row.additionalEligiblePairs}
                      </TableCell>
                      <TableCell className="text-xs tabular-nums">
                        {row.branchDisparityPct}%
                      </TableCell>
                      <TableCell className="text-xs tabular-nums text-muted-foreground">
                        {row.executionTimeMs}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}

        {/* Branch-wise Coverage */}
        {result.branchCoverage.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-sm font-semibold flex items-center gap-1.5">
              <Users className="size-4 text-primary" />
              Projected Branch-Wise Coverage
            </h3>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {result.branchCoverage.map((b) => (
                <div
                  key={b.branchName}
                  className="rounded-xl border bg-muted/20 p-3.5 text-xs space-y-1.5"
                >
                  <p className="font-semibold truncate">{b.branchName}</p>
                  <p className="text-muted-foreground">
                    Eligible: {b.beforeEligibleStudents} → {b.afterEligibleStudents} /{" "}
                    {b.totalStudents}
                  </p>
                  <Progress value={b.coverageGainPct} />
                  <p className="text-[11px] text-muted-foreground">
                    {b.studentsGaining} student(s) gaining (+{b.coverageGainPct}%)
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
