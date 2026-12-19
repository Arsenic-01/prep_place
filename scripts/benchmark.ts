import * as fs from "node:fs";
import * as path from "node:path";
import { performance } from "node:perf_hooks";

import {
  evaluateJobEligibility,
  type SkillLearningCostMap,
  type SkillPrerequisiteEdge,
  type StudentEligibilityProfile,
  type StudentSkillEntry,
} from "../lib/eligibility";
import {
  optimizeStudentLearningRoadmap,
  type OptimizerJobInput,
} from "../lib/learning-optimizer";

// ─── Seeded Deterministic PRNG (Mulberry32) ──────────────────
function createRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function statsSummary(values: number[]) {
  const n = values.length;
  if (n === 0) return { mean: 0, sd: 0, ci95: 0 };
  const mean = values.reduce((a, b) => a + b, 0) / n;
  const variance =
    n > 1
      ? values.reduce((s, v) => s + (v - mean) ** 2, 0) / (n - 1)
      : 0;
  const sd = Math.sqrt(variance);
  const ci95 = n > 1 ? 1.96 * (sd / Math.sqrt(n)) : 0;
  return {
    mean: Math.round(mean * 1000) / 1000,
    sd: Math.round(sd * 1000) / 1000,
    ci95: Math.round(ci95 * 1000) / 1000,
  };
}

// ─── Synthetic Isolated Dataset Generator ────────────────────
type SyntheticDataset = {
  students: {
    profile: StudentEligibilityProfile;
    branchName: string;
    skills: StudentSkillEntry[];
  }[];
  jobs: OptimizerJobInput[];
  prerequisites: SkillPrerequisiteEdge[];
  learningCosts: SkillLearningCostMap;
  skillNames: Map<number, string>;
};

const SKILL_CLUSTERS = [
  [1, 2, 3], // SQL, Python, ML (correlated data cluster)
  [4, 5, 6], // React, TS, Node (full-stack cluster)
  [7, 8, 9], // Docker, K8s, AWS (cloud cluster)
  [10, 11, 12], // Java, Spring, System Design
];

function generateSyntheticDataset(opts: {
  seed: number;
  numStudents: number;
  numJobs: number;
  numSkills: number;
  numBranches?: number;
  nowMs?: number;
}): SyntheticDataset {
  const rng = createRng(opts.seed);
  const numBranches = opts.numBranches ?? 3;
  const nowMs = opts.nowMs ?? Date.UTC(2026, 11, 19);
  const branchNames = ["CSE", "IT", "ECE", "ME", "EE"].slice(0, numBranches);
  const skillNames = new Map<number, string>();
  for (let s = 1; s <= opts.numSkills; s++) {
    skillNames.set(s, `Skill_${s}`);
  }

  // Prerequisite DAG (acyclic: smaller id -> larger id)
  const prerequisites: SkillPrerequisiteEdge[] = [];
  if (opts.numSkills >= 12) {
    prerequisites.push(
      { skillId: 3, skillName: "Skill_3", prerequisiteSkillId: 2, prerequisiteSkillName: "Skill_2", minRequiredLevel: 2 },
      { skillId: 8, skillName: "Skill_8", prerequisiteSkillId: 7, prerequisiteSkillName: "Skill_7", minRequiredLevel: 2 },
      { skillId: 11, skillName: "Skill_11", prerequisiteSkillId: 10, prerequisiteSkillName: "Skill_10", minRequiredLevel: 2 },
    );
  }

  const learningCosts: SkillLearningCostMap = new Map();
  for (let s = 1; s <= opts.numSkills; s++) {
    const hrsPerLvl = 2 + Math.floor(rng() * 4); // 2..5h per level
    learningCosts.set(`${s}`, hrsPerLvl);
  }

  // Generate jobs with correlated mandatory skill bundles
  const jobs: OptimizerJobInput[] = [];
  for (let j = 1; j <= opts.numJobs; j++) {
    const ctc = (6 + Math.floor(rng() * 20)) * 100_000;
    const deadlineDays = 10 + Math.floor(rng() * 30);
    const deadline = new Date(nowMs + deadlineDays * 86_400_000);
    const minCgpa = (6.0 + Math.floor(rng() * 26) / 10).toFixed(2);
    const branchCount = 1 + Math.floor(rng() * numBranches);
    const allowedBranches = Array.from({ length: branchCount }, (_, idx) => idx + 1);

    const requiredSkills: OptimizerJobInput["requiredSkills"] = [];
    const chosen = new Set<number>();

    // 70% of jobs draw from correlated skill clusters to mirror real hiring bundles
    if (rng() < 0.7 && opts.numSkills >= 12) {
      const cluster = SKILL_CLUSTERS[Math.floor(rng() * SKILL_CLUSTERS.length)];
      const take = 2 + (rng() < 0.5 ? 1 : 0);
      for (let t = 0; t < Math.min(take, cluster.length); t++) {
        chosen.add(cluster[t]);
      }
    }
    const targetCount = 2 + Math.floor(rng() * 2);
    while (chosen.size < Math.min(targetCount, opts.numSkills)) {
      chosen.add(1 + Math.floor(rng() * opts.numSkills));
    }

    for (const sid of chosen) {
      requiredSkills.push({
        skillId: sid,
        skillName: skillNames.get(sid)!,
        isMandatory: true,
        minimumProficiency: 2 + Math.floor(rng() * 2), // level 2 or 3
      });
    }

    jobs.push({
      id: j,
      title: `Role_${j}`,
      companyName: `Company_${(j % 15) + 1}`,
      ctc: String(ctc),
      deadline,
      allowedBranches,
      rules: {
        minCgpa,
        minTenthPct: "65",
        minTwelfthPct: "65",
        maxBacklogs: rng() < 0.8 ? 0 : 1,
      },
      requiredSkills,
    });
  }

  // Generate students
  const students: SyntheticDataset["students"] = [];
  for (let s = 1; s <= opts.numStudents; s++) {
    const branchId = 1 + Math.floor(rng() * numBranches);
    const cgpa = (5.8 + rng() * 3.8).toFixed(2);
    const tenth = (62 + rng() * 35).toFixed(1);
    const twelfth = (60 + rng() * 36).toFixed(1);
    const backlogs = rng() < 0.12 ? 1 : 0;

    const skills: StudentSkillEntry[] = [];
    for (let sk = 1; sk <= opts.numSkills; sk++) {
      if (rng() < 0.25) {
        skills.push({ skillId: sk, proficiency: 1 + Math.floor(rng() * 3) });
      }
    }
    students.push({
      profile: {
        branchId,
        cgpa,
        tenthPct: tenth,
        twelfthPct: twelfth,
        backlogs,
      },
      branchName: branchNames[branchId - 1],
      skills,
    });
  }

  return { students, jobs, prerequisites, learningCosts, skillNames };
}

// ─── Baseline Ranking Evaluators (Identical Budget & Rules) ──
function evaluateSkillSubset(
  profile: StudentEligibilityProfile,
  baseSkills: StudentSkillEntry[],
  jobs: OptimizerJobInput[],
  chosenLevels: Map<number, number>,
  prerequisites: SkillPrerequisiteEdge[],
  learningCosts: SkillLearningCostMap,
  budget: number,
  dailyHours: number,
  nowMs: number,
): { before: number; after: number; gain: number; hoursUsed: number } {
  const baseMap = new Map(baseSkills.map((s) => [s.skillId, s.proficiency]));
  const augmented: StudentSkillEntry[] = [];
  const allIds = new Set([...baseMap.keys(), ...chosenLevels.keys()]);
  let hoursUsed = 0;

  for (const [sid, targetLvl] of chosenLevels.entries()) {
    const cur = baseMap.get(sid) ?? 0;
    if (targetLvl > cur) {
      const perLvl = learningCosts.get(`${sid}`) ?? 4;
      hoursUsed += (targetLvl - cur) * perLvl;
    }
  }
  if (hoursUsed > budget) hoursUsed = budget;

  for (const sid of allIds) {
    augmented.push({
      skillId: sid,
      proficiency: Math.max(baseMap.get(sid) ?? 0, chosenLevels.get(sid) ?? 0),
    });
  }

  let before = 0;
  let after = 0;
  for (const j of jobs) {
    const eBefore = evaluateJobEligibility(
      { ...profile, dailyLearningHours: dailyHours },
      baseSkills,
      { ctc: j.ctc, deadline: j.deadline, allowedBranches: j.allowedBranches, rules: j.rules, requiredSkills: j.requiredSkills, prerequisites, learningCosts },
    );
    if (eBefore.isEligible) {
      before++;
      after++;
      continue;
    }
    const eAfter = evaluateJobEligibility(
      { ...profile, dailyLearningHours: dailyHours },
      augmented,
      { ctc: j.ctc, deadline: j.deadline, allowedBranches: j.allowedBranches, rules: j.rules, requiredSkills: j.requiredSkills, prerequisites, learningCosts },
    );
    if (eAfter.isEligible) {
      const daysLeft = Math.max(0, Math.floor((new Date(j.deadline).getTime() - nowMs) / 86_400_000));
      if (hoursUsed <= daysLeft * dailyHours) after++;
    }
  }
  return { before, after, gain: Math.max(0, after - before), hoursUsed };
}

function runBaselineForStudent(
  algo: "random" | "frequency" | "tfidf" | "greedy_set_cover",
  student: SyntheticDataset["students"][number],
  dataset: SyntheticDataset,
  budget: number,
  dailyHours: number,
  seed: number,
  nowMs: number,
) {
  const rng = createRng(seed);
  const baseMap = new Map(student.skills.map((s) => [s.skillId, s.proficiency]));
  const eligibleJobs = dataset.jobs.filter((j) => {
    const ev = evaluateJobEligibility(student.profile, student.skills, {
      ctc: j.ctc,
      deadline: j.deadline,
      allowedBranches: j.allowedBranches,
      rules: j.rules,
      requiredSkills: j.requiredSkills,
    });
    return !ev.hasHardBlocker && !ev.isEligible;
  });

  // Collect candidate skill -> { targetLvl, freq, tfidf, hours }
  const docCount = Math.max(1, dataset.jobs.length);
  const jobDf = new Map<number, number>();
  for (const j of dataset.jobs) {
    for (const r of j.requiredSkills) {
      jobDf.set(r.skillId, (jobDf.get(r.skillId) ?? 0) + 1);
    }
  }

  const cand = new Map<number, { target: number; freq: number; tfidf: number; hours: number }>();
  for (const j of eligibleJobs) {
    for (const r of j.requiredSkills) {
      const cur = baseMap.get(r.skillId) ?? 0;
      if (cur >= r.minimumProficiency) continue;
      const prev = cand.get(r.skillId);
      const target = prev ? Math.max(prev.target, r.minimumProficiency) : r.minimumProficiency;
      const hours = (target - cur) * (dataset.learningCosts.get(`${r.skillId}`) ?? 4);
      const idf = Math.log(1 + docCount / (jobDf.get(r.skillId) ?? 1));
      cand.set(r.skillId, {
        target,
        freq: (prev?.freq ?? 0) + 1,
        tfidf: (prev?.tfidf ?? 0) + idf,
        hours,
      });
    }
  }

  const list = Array.from(cand.entries()).map(([skillId, info]) => ({ skillId, ...info }));
  if (algo === "random") {
    for (let i = list.length - 1; i > 0; i--) {
      const k = Math.floor(rng() * (i + 1));
      [list[i], list[k]] = [list[k], list[i]];
    }
  } else if (algo === "frequency") {
    list.sort((a, b) => b.freq - a.freq);
  } else if (algo === "tfidf") {
    list.sort((a, b) => b.tfidf - a.tfidf);
  } else {
    // greedy_set_cover: frequency / hours
    list.sort((a, b) => b.freq / Math.max(1, b.hours) - a.freq / Math.max(1, a.hours));
  }

  const chosen = new Map<number, number>();
  let used = 0;
  for (const item of list) {
    if (used + item.hours <= budget) {
      chosen.set(item.skillId, item.target);
      used += item.hours;
    }
  }
  return evaluateSkillSubset(
    student.profile,
    student.skills,
    dataset.jobs,
    chosen,
    dataset.prerequisites,
    dataset.learningCosts,
    budget,
    dailyHours,
    nowMs,
  );
}

// ─── Main Experiment Runner ──────────────────────────────────
const NOW_MS = Date.UTC(2026, 11, 19);
const BUDGETS = [10, 20, 40, 60];
const TRIAL_SEEDS = [101, 202, 303];

type AlgoName =
  | "Random"
  | "Most Frequent Skills"
  | "TF-IDF Similarity"
  | "Greedy Weighted Set Cover"
  | "Proposed Constraint-Aware";

const ALGOS: AlgoName[] = [
  "Random",
  "Most Frequent Skills",
  "TF-IDF Similarity",
  "Greedy Weighted Set Cover",
  "Proposed Constraint-Aware",
];

type BudgetResultRow = {
  budgetHours: number;
  algorithm: AlgoName;
  meanEligibilityGain: number;
  sdEligibilityGain: number;
  ci95EligibilityGain: number;
  meanLearningEfficiency: number;
  studentCoveragePct: number;
  opportunityRecoveryRatePct: number;
  avgExecutionTimeMs: number;
};

const budgetResults: BudgetResultRow[] = [];

console.log("Running PrepPlace Research Benchmark (isolated synthetic datasets)...");

for (const budget of BUDGETS) {
  const perAlgoGain: Record<AlgoName, number[]> = {
    Random: [],
    "Most Frequent Skills": [],
    "TF-IDF Similarity": [],
    "Greedy Weighted Set Cover": [],
    "Proposed Constraint-Aware": [],
  };
  const perAlgoEff: Record<AlgoName, number[]> = {
    Random: [],
    "Most Frequent Skills": [],
    "TF-IDF Similarity": [],
    "Greedy Weighted Set Cover": [],
    "Proposed Constraint-Aware": [],
  };
  const perAlgoCov: Record<AlgoName, number[]> = {
    Random: [],
    "Most Frequent Skills": [],
    "TF-IDF Similarity": [],
    "Greedy Weighted Set Cover": [],
    "Proposed Constraint-Aware": [],
  };
  const perAlgoOrr: Record<AlgoName, number[]> = {
    Random: [],
    "Most Frequent Skills": [],
    "TF-IDF Similarity": [],
    "Greedy Weighted Set Cover": [],
    "Proposed Constraint-Aware": [],
  };
  const perAlgoTime: Record<AlgoName, number[]> = {
    Random: [],
    "Most Frequent Skills": [],
    "TF-IDF Similarity": [],
    "Greedy Weighted Set Cover": [],
    "Proposed Constraint-Aware": [],
  };

  for (const seed of TRIAL_SEEDS) {
    const ds = generateSyntheticDataset({
      seed: seed + budget,
      numStudents: 100,
      numJobs: 40,
      numSkills: 16,
      numBranches: 3,
      nowMs: NOW_MS,
    });

    for (const algo of ALGOS) {
      const t0 = performance.now();
      let totalGain = 0;
      let totalHours = 0;
      let gainedCount = 0;
      let zeroInit = 0;
      let zeroRecovered = 0;

      for (let i = 0; i < ds.students.length; i++) {
        const st = ds.students[i];
        let before = 0;
        let gain = 0;
        let hours = 0;

        if (algo === "Proposed Constraint-Aware") {
          const res = optimizeStudentLearningRoadmap(st.profile, st.skills, ds.jobs, {
            learningBudgetHours: budget,
            dailyLearningHours: 2.5,
            mode: "job_count",
            prerequisites: ds.prerequisites,
            learningCosts: ds.learningCosts,
            nowMs: NOW_MS,
          });
          before = res.currentEligibleCount;
          gain = res.additionalOpportunities;
          hours = res.totalEstimatedHours;
        } else {
          const mapKey =
            algo === "Random"
              ? "random"
              : algo === "Most Frequent Skills"
                ? "frequency"
                : algo === "TF-IDF Similarity"
                  ? "tfidf"
                  : "greedy_set_cover";
          const res = runBaselineForStudent(
            mapKey,
            st,
            ds,
            budget,
            2.5,
            seed * 1000 + i,
            NOW_MS,
          );
          before = res.before;
          gain = res.gain;
          hours = res.hoursUsed;
        }

        totalGain += gain;
        totalHours += hours;
        if (gain > 0) gainedCount++;
        if (before === 0) {
          zeroInit++;
          if (gain > 0) zeroRecovered++;
        }
      }

      const elapsed = performance.now() - t0;
      perAlgoGain[algo].push(totalGain / ds.students.length);
      perAlgoEff[algo].push(totalHours > 0 ? totalGain / totalHours : 0);
      perAlgoCov[algo].push((gainedCount / ds.students.length) * 100);
      perAlgoOrr[algo].push(zeroInit > 0 ? (zeroRecovered / zeroInit) * 100 : 0);
      perAlgoTime[algo].push(elapsed);
    }
  }

  for (const algo of ALGOS) {
    const g = statsSummary(perAlgoGain[algo]);
    const e = statsSummary(perAlgoEff[algo]);
    const c = statsSummary(perAlgoCov[algo]);
    const o = statsSummary(perAlgoOrr[algo]);
    const t = statsSummary(perAlgoTime[algo]);
    budgetResults.push({
      budgetHours: budget,
      algorithm: algo,
      meanEligibilityGain: g.mean,
      sdEligibilityGain: g.sd,
      ci95EligibilityGain: g.ci95,
      meanLearningEfficiency: e.mean,
      studentCoveragePct: c.mean,
      opportunityRecoveryRatePct: o.mean,
      avgExecutionTimeMs: t.mean,
    });
  }
}

// ─── Ablation Study (Budget = 30h) ───────────────────────────
const ablationConfigs = [
  { variant: "Full Proposed Model", useDeadlineAwareness: true, usePrerequisites: true, useComplementaryCombinations: true, useCostTieBreak: true },
  { variant: "Without Synergy (Single-Skill Greedy)", useDeadlineAwareness: true, usePrerequisites: true, useComplementaryCombinations: false, useCostTieBreak: true },
  { variant: "Without Deadlines", useDeadlineAwareness: false, usePrerequisites: true, useComplementaryCombinations: true, useCostTieBreak: true },
  { variant: "Without Prerequisites", useDeadlineAwareness: true, usePrerequisites: false, useComplementaryCombinations: true, useCostTieBreak: true },
  { variant: "Without Cost Tie-Break", useDeadlineAwareness: true, usePrerequisites: true, useComplementaryCombinations: true, useCostTieBreak: false },
];

const ablationDs = generateSyntheticDataset({
  seed: 777,
  numStudents: 120,
  numJobs: 40,
  numSkills: 16,
  numBranches: 3,
  nowMs: NOW_MS,
});

const ablationResults = ablationConfigs.map((cfg) => {
  let gainSum = 0;
  let hoursSum = 0;
  let timeSum = 0;
  for (const st of ablationDs.students) {
    const res = optimizeStudentLearningRoadmap(st.profile, st.skills, ablationDs.jobs, {
      learningBudgetHours: 30,
      dailyLearningHours: 2.5,
      mode: "job_count",
      prerequisites: ablationDs.prerequisites,
      learningCosts: ablationDs.learningCosts,
      useDeadlineAwareness: cfg.useDeadlineAwareness,
      usePrerequisites: cfg.usePrerequisites,
      useComplementaryCombinations: cfg.useComplementaryCombinations,
      useCostTieBreak: cfg.useCostTieBreak,
      nowMs: NOW_MS,
    });
    gainSum += res.additionalOpportunities;
    hoursSum += res.totalEstimatedHours;
    timeSum += res.executionTimeMs;
  }
  return {
    variant: cfg.variant,
    meanEligibilityGain: Math.round((gainSum / ablationDs.students.length) * 1000) / 1000,
    meanHoursUsed: Math.round((hoursSum / ablationDs.students.length) * 100) / 100,
    efficiency: hoursSum > 0 ? Math.round((gainSum / hoursSum) * 1000) / 1000 : 0,
    totalTimeMs: Math.round(timeSum * 100) / 100,
  };
});

// ─── Save JSON & CSV Outputs ─────────────────────────────────
const outDir = path.join(process.cwd(), "benchmarks");
fs.mkdirSync(outDir, { recursive: true });

const payload = {
  generatedAt: new Date(NOW_MS).toISOString(),
  trialsPerBudget: TRIAL_SEEDS.length,
  studentsPerTrial: 100,
  jobsPerTrial: 40,
  skillsPerTrial: 16,
  budgetComparison: budgetResults,
  ablationStudy: ablationResults,
};

fs.writeFileSync(path.join(outDir, "results.json"), JSON.stringify(payload, null, 2));

const csvHeader = [
  "budget_hours",
  "algorithm",
  "mean_eg",
  "sd_eg",
  "ci95_eg",
  "mean_le",
  "student_coverage_pct",
  "orr_pct",
  "avg_exec_ms",
].join(",");
const csvRows = budgetResults.map((r) =>
  [
    r.budgetHours,
    `"${r.algorithm}"`,
    r.meanEligibilityGain,
    r.sdEligibilityGain,
    r.ci95EligibilityGain,
    r.meanLearningEfficiency,
    r.studentCoveragePct,
    r.opportunityRecoveryRatePct,
    r.avgExecutionTimeMs,
  ].join(","),
);
fs.writeFileSync(path.join(outDir, "results.csv"), [csvHeader, ...csvRows].join("\n"));

console.log("\n=== Budget Comparison (Mean Eligibility Gain) ===");
console.table(budgetResults);
console.log("\n=== Ablation Study (Budget = 30h, 120 students) ===");
console.table(ablationResults);
console.log(`\nSaved benchmarks/results.json and benchmarks/results.csv`);
