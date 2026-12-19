export type StudentCohortInput = {
  studentId: number;
  name: string;
  branchId?: number;
  branchName: string;
  cgpa?: number | null;
  tenthPct?: number | null;
  twelfthPct?: number | null;
  backlogs?: number;
  skillProficiencies: Record<string, number>; // skillName -> 0..5
};

export type JobRequirementInput = {
  jobId: number;
  title: string;
  companyName: string;
  ctc?: number | null;
  allowedBranchIds?: number[];
  minCgpa?: number | null;
  minTenthPct?: number | null;
  minTwelfthPct?: number | null;
  maxBacklogs?: number | null;
  skills: { skillName: string; isMandatory: boolean; minProficiency: number }[];
};

export type CohortSummary = {
  cohortId: number;
  label: string;
  studentCount: number;
  students: string[];
  topMissingSkills: { skillName: string; avgGap: number; affectedStudents: number }[];
};

export type WorkshopRecommendation = {
  rank: number;
  skillName: string;
  studentsHelped: number;
  jobPairsUnlocked: number;
  impactedJobs: string[];
  coveragePct: number;
};

export type BatchOptimizationResult = {
  totalStudents: number;
  totalOpenJobs: number;
  totalSkillGaps: number;
  cohorts: CohortSummary[];
  recommendedWorkshops: WorkshopRecommendation[];
};

export type WorkshopOptimizerConfig = {
  maxWorkshops: number;
  trainingBudgetInr: number;
  maxTotalHours: number;
  seatCapacityPerWorkshop: number;
  defaultWorkshopHours?: number;
  defaultWorkshopCostInr?: number;
  prioritizeZeroEligible?: boolean;
};

export type AdvancedWorkshopPlan = {
  skillName: string;
  durationHours: number;
  costInr: number;
  seatCapacity: number;
  enrolledStudentIds: number[];
  enrolledStudentNames: string[];
  utilizationPct: number;
  studentsGainingEligibility: number;
  zeroToPositiveCount: number;
  additionalEligiblePairs: number;
  impactedJobs: string[];
};

export type AlgorithmComparisonRow = {
  algorithm: string;
  selectedSkills: string[];
  studentsGainingEligibility: number;
  zeroToPositiveStudents: number;
  additionalEligiblePairs: number;
  totalHours: number;
  totalCostInr: number;
  branchDisparityPct: number;
  executionTimeMs: number;
};

export type BranchCoverageRow = {
  branchName: string;
  totalStudents: number;
  beforeEligibleStudents: number;
  afterEligibleStudents: number;
  studentsGaining: number;
  coverageGainPct: number;
};

export type InstitutionalOptimizationResult = {
  config: WorkshopOptimizerConfig;
  beforeEligibleStudents: number;
  afterEligibleStudents: number;
  beforeZeroEligibleStudents: number;
  afterZeroEligibleStudents: number;
  zeroToPositiveRecovered: number;
  studentsGainingEligibility: number;
  additionalEligiblePairs: number;
  totalCostInr: number;
  totalHours: number;
  selectedWorkshops: AdvancedWorkshopPlan[];
  branchCoverage: BranchCoverageRow[];
  algorithmComparison: AlgorithmComparisonRow[];
  executionTimeMs: number;
};

function euclidean(a: number[], b: number[]): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    sum += d * d;
  }
  return Math.sqrt(sum);
}

/**
 * Deterministic K-Means clustering on student skill-gap vectors +
 * Greedy Weighted Set Cover to select the highest-impact TPO workshops.
 * Retained as baseline algorithm alongside the constraint-based optimizer.
 */
export function optimizeBatchCohortsAndWorkshops(
  students: StudentCohortInput[],
  jobs: JobRequirementInput[],
  maxWorkshops = 4,
): BatchOptimizationResult {
  const demandSkills = Array.from(
    new Set(jobs.flatMap((j) => j.skills.map((s) => s.skillName))),
  );

  if (students.length === 0 || jobs.length === 0 || demandSkills.length === 0) {
    return {
      totalStudents: students.length,
      totalOpenJobs: jobs.length,
      totalSkillGaps: 0,
      cohorts: [],
      recommendedWorkshops: [],
    };
  }

  const gapMatrix: number[][] = students.map((st) =>
    demandSkills.map((sk) => {
      const current = st.skillProficiencies[sk] ?? 0;
      let maxReq = 0;
      for (const j of jobs) {
        const found = j.skills.find((s) => s.skillName === sk);
        if (found) maxReq = Math.max(maxReq, found.minProficiency);
      }
      return Math.max(0, maxReq - current);
    }),
  );

  const totalSkillGaps = gapMatrix.reduce(
    (acc, row) => acc + row.filter((v) => v > 0).length,
    0,
  );

  const k = Math.min(3, Math.max(1, Math.floor(students.length / 2) || 1));
  const centroids: number[][] = [];
  for (let i = 0; i < k; i++) {
    const idx = Math.floor((i * (students.length - 1)) / Math.max(1, k - 1));
    centroids.push([...gapMatrix[idx]]);
  }

  const assignments = new Array<number>(students.length).fill(0);
  for (let iter = 0; iter < 12; iter++) {
    let changed = false;
    for (let s = 0; s < students.length; s++) {
      let bestC = 0;
      let bestDist = Infinity;
      for (let c = 0; c < k; c++) {
        const d = euclidean(gapMatrix[s], centroids[c]);
        if (d < bestDist) {
          bestDist = d;
          bestC = c;
        }
      }
      if (assignments[s] !== bestC) {
        assignments[s] = bestC;
        changed = true;
      }
    }
    if (!changed) break;

    for (let c = 0; c < k; c++) {
      const members = gapMatrix.filter((_, idx) => assignments[idx] === c);
      if (members.length === 0) continue;
      for (let d = 0; d < demandSkills.length; d++) {
        centroids[c][d] =
          members.reduce((sum, row) => sum + row[d], 0) / members.length;
      }
    }
  }

  const cohorts: CohortSummary[] = [];
  for (let c = 0; c < k; c++) {
    const memberIdx = assignments
      .map((a, idx) => (a === c ? idx : -1))
      .filter((idx) => idx >= 0);
    if (memberIdx.length === 0) continue;

    const topMissingSkills = demandSkills
      .map((skillName, d) => {
        const gaps = memberIdx.map((idx) => gapMatrix[idx][d]);
        const affectedStudents = gaps.filter((v) => v > 0).length;
        const avgGap =
          gaps.reduce((sum, v) => sum + v, 0) / Math.max(1, memberIdx.length);
        return {
          skillName,
          avgGap: Math.round(avgGap * 100) / 100,
          affectedStudents,
        };
      })
      .filter((s) => s.affectedStudents > 0)
      .sort((a, b) => b.affectedStudents - a.affectedStudents || b.avgGap - a.avgGap)
      .slice(0, 4);

    const label =
      topMissingSkills.length === 0
        ? "Placement Ready Cohort"
        : `${topMissingSkills[0].skillName} Focus Group`;

    cohorts.push({
      cohortId: c + 1,
      label,
      studentCount: memberIdx.length,
      students: memberIdx.map((idx) => students[idx].name),
      topMissingSkills,
    });
  }

  type GapPair = { key: string; studentId: number; jobId: number; skillName: string; jobLabel: string; weight: number };
  const allPairs: GapPair[] = [];
  for (const st of students) {
    for (const j of jobs) {
      for (const req of j.skills) {
        const current = st.skillProficiencies[req.skillName] ?? 0;
        if (current < req.minProficiency) {
          allPairs.push({
            key: `${st.studentId}:${j.jobId}:${req.skillName}`,
            studentId: st.studentId,
            jobId: j.jobId,
            skillName: req.skillName,
            jobLabel: `${j.title} (${j.companyName})`,
            weight: req.isMandatory ? 2 : 1,
          });
        }
      }
    }
  }

  const uncovered = new Set(allPairs.map((p) => p.key));
  const totalWeight = allPairs.reduce((s, p) => s + p.weight, 0) || 1;
  const usedSkills = new Set<string>();
  const recommendedWorkshops: WorkshopRecommendation[] = [];

  for (let rank = 1; rank <= maxWorkshops; rank++) {
    let bestSkill = "";
    let bestScore = 0;
    let bestPairs: GapPair[] = [];

    for (const sk of demandSkills) {
      if (usedSkills.has(sk)) continue;
      const coveredBySkill = allPairs.filter(
        (p) => p.skillName === sk && uncovered.has(p.key),
      );
      const score = coveredBySkill.reduce((s, p) => s + p.weight, 0);
      if (score > bestScore) {
        bestScore = score;
        bestSkill = sk;
        bestPairs = coveredBySkill;
      }
    }

    if (!bestSkill || bestScore === 0) break;
    usedSkills.add(bestSkill);
    for (const p of bestPairs) uncovered.delete(p.key);

    recommendedWorkshops.push({
      rank,
      skillName: bestSkill,
      studentsHelped: new Set(bestPairs.map((p) => p.studentId)).size,
      jobPairsUnlocked: new Set(bestPairs.map((p) => `${p.studentId}:${p.jobId}`)).size,
      impactedJobs: Array.from(new Set(bestPairs.map((p) => p.jobLabel))).slice(0, 3),
      coveragePct: Math.round((bestScore / totalWeight) * 100),
    });
  }

  return {
    totalStudents: students.length,
    totalOpenJobs: jobs.length,
    totalSkillGaps,
    cohorts: cohorts.sort((a, b) => b.studentCount - a.studentCount),
    recommendedWorkshops,
  };
}

// ─── Module 3: Constraint-Based Institutional Workshop Optimizer ─

function passesAcademicConstraints(st: StudentCohortInput, j: JobRequirementInput): boolean {
  if (j.allowedBranchIds && j.allowedBranchIds.length > 0 && st.branchId !== undefined) {
    if (!j.allowedBranchIds.includes(st.branchId)) return false;
  }
  if (j.minCgpa !== null && j.minCgpa !== undefined && st.cgpa !== undefined) {
    if (st.cgpa === null || st.cgpa < j.minCgpa) return false;
  }
  if (j.minTenthPct !== null && j.minTenthPct !== undefined && st.tenthPct !== undefined) {
    if (st.tenthPct === null || st.tenthPct < j.minTenthPct) return false;
  }
  if (j.minTwelfthPct !== null && j.minTwelfthPct !== undefined && st.twelfthPct !== undefined) {
    if (st.twelfthPct === null || st.twelfthPct < j.minTwelfthPct) return false;
  }
  if (j.maxBacklogs !== null && j.maxBacklogs !== undefined && st.backlogs !== undefined) {
    if (st.backlogs > j.maxBacklogs) return false;
  }
  return true;
}

function isStudentEligibleForJobWithSkills(
  st: StudentCohortInput,
  j: JobRequirementInput,
  boostedSkills: Map<string, number>,
): boolean {
  if (!passesAcademicConstraints(st, j)) return false;
  for (const req of j.skills) {
    if (!req.isMandatory) continue;
    const base = st.skillProficiencies[req.skillName] ?? 0;
    const boost = boostedSkills.get(req.skillName) ?? 0;
    if (Math.max(base, boost) < req.minProficiency) return false;
  }
  return true;
}

function computeBranchDisparity(
  students: StudentCohortInput[],
  gainingSet: Set<number>,
): number {
  const byBranch = new Map<string, { total: number; gained: number }>();
  for (const st of students) {
    const cur = byBranch.get(st.branchName) ?? { total: 0, gained: 0 };
    cur.total++;
    if (gainingSet.has(st.studentId)) cur.gained++;
    byBranch.set(st.branchName, cur);
  }
  const rates = Array.from(byBranch.values()).map((b) =>
    b.total > 0 ? (b.gained / b.total) * 100 : 0,
  );
  if (rates.length <= 1) return 0;
  return Math.round((Math.max(...rates) - Math.min(...rates)) * 10) / 10;
}

function evaluateWorkshopSet(
  students: StudentCohortInput[],
  jobs: JobRequirementInput[],
  selectedSkills: string[],
  baselineJobCounts: Map<number, number>,
  config: WorkshopOptimizerConfig,
): {
  studentsGainingEligibility: number;
  zeroToPositiveStudents: number;
  additionalEligiblePairs: number;
  gainingStudentIds: Set<number>;
  branchDisparityPct: number;
  perWorkshopEnrollments: Map<string, number[]>;
  perWorkshopImpact: Map<string, { students: number; zeroToPos: number; pairs: number; jobs: string[] }>;
} {
  const boosted = new Map<string, number>();
  for (const sk of selectedSkills) boosted.set(sk, 3); // Standard workshop target level 3

  // Seat allocation: prioritize zero-eligible students, then students unlocked for more jobs
  const perWorkshopEnrollments = new Map<string, number[]>();
  const studentBoosts = new Map<number, Map<string, number>>();
  const perWorkshopImpact = new Map<
    string,
    { students: number; zeroToPos: number; pairs: number; jobs: string[] }
  >();

  for (const sk of selectedSkills) {
    const candidates: { st: StudentCohortInput; priority: number }[] = [];
    for (const st of students) {
      const baseLvl = st.skillProficiencies[sk] ?? 0;
      const needsSkill = jobs.some(
        (j) =>
          passesAcademicConstraints(st, j) &&
          j.skills.some((r) => r.isMandatory && r.skillName === sk && baseLvl < r.minProficiency),
      );
      if (!needsSkill) continue;
      const baseEligible = baselineJobCounts.get(st.studentId) ?? 0;
      const priority = (baseEligible === 0 ? 100 : 10) + (3 - baseLvl);
      candidates.push({ st, priority });
    }
    candidates.sort((a, b) => b.priority - a.priority);
    const enrolled = candidates.slice(0, config.seatCapacityPerWorkshop).map((c) => c.st.studentId);
    perWorkshopEnrollments.set(sk, enrolled);
    for (const sid of enrolled) {
      const m = studentBoosts.get(sid) ?? new Map<string, number>();
      m.set(sk, Math.max(m.get(sk) ?? 0, 3));
      studentBoosts.set(sid, m);
    }
    perWorkshopImpact.set(sk, { students: 0, zeroToPos: 0, pairs: 0, jobs: [] });
  }

  let additionalEligiblePairs = 0;
  let zeroToPositiveStudents = 0;
  const gainingStudentIds = new Set<number>();

  for (const st of students) {
    const baseEligible = baselineJobCounts.get(st.studentId) ?? 0;
    const sBoost = studentBoosts.get(st.studentId);
    if (!sBoost) continue;

    let afterCount = 0;
    for (const j of jobs) {
      if (isStudentEligibleForJobWithSkills(st, j, sBoost)) {
        afterCount++;
        const wasEligible = isStudentEligibleForJobWithSkills(st, j, new Map());
        if (!wasEligible) {
          for (const sk of selectedSkills) {
            if (
              sBoost.has(sk) &&
              j.skills.some((r) => r.isMandatory && r.skillName === sk)
            ) {
              const info = perWorkshopImpact.get(sk)!;
              info.pairs++;
              const label = `${j.title} (${j.companyName})`;
              if (!info.jobs.includes(label) && info.jobs.length < 3) {
                info.jobs.push(label);
              }
            }
          }
        }
      }
    }
    const delta = afterCount - baseEligible;
    if (delta > 0) {
      gainingStudentIds.add(st.studentId);
      additionalEligiblePairs += delta;
      if (baseEligible === 0) zeroToPositiveStudents++;
      for (const sk of selectedSkills) {
        if (sBoost.has(sk)) {
          const info = perWorkshopImpact.get(sk)!;
          info.students++;
          if (baseEligible === 0) info.zeroToPos++;
        }
      }
    }
  }

  void boosted;
  return {
    studentsGainingEligibility: gainingStudentIds.size,
    zeroToPositiveStudents,
    additionalEligiblePairs,
    gainingStudentIds,
    branchDisparityPct: computeBranchDisparity(students, gainingStudentIds),
    perWorkshopEnrollments,
    perWorkshopImpact,
  };
}

/**
 * Advanced Module 3 Optimizer:
 * Compares (1) Frequency Baseline, (2) Greedy Weighted Set Cover Baseline, and
 * (3) Proposed Constraint-Based Eligibility Optimizer (handles complementary
 * workshop combinations, seat capacity, budget, duration, and zero-to-positive priority).
 */
export function optimizeWorkshopsConstraintBased(
  students: StudentCohortInput[],
  jobs: JobRequirementInput[],
  config: WorkshopOptimizerConfig,
): InstitutionalOptimizationResult {
  const t0 = performance.now();
  const wsHours = config.defaultWorkshopHours ?? 6;
  const wsCost = config.defaultWorkshopCostInr ?? 8000;
  const maxByBudget = Math.floor(config.trainingBudgetInr / Math.max(1, wsCost));
  const maxByHours = Math.floor(config.maxTotalHours / Math.max(1, wsHours));
  const effectiveMax = Math.max(
    0,
    Math.min(config.maxWorkshops, maxByBudget, maxByHours),
  );

  // Compute baseline eligibility counts per student
  const baselineJobCounts = new Map<number, number>();
  let beforeEligibleStudents = 0;
  let beforeZeroEligibleStudents = 0;
  for (const st of students) {
    let cnt = 0;
    for (const j of jobs) {
      if (isStudentEligibleForJobWithSkills(st, j, new Map())) cnt++;
    }
    baselineJobCounts.set(st.studentId, cnt);
    if (cnt > 0) beforeEligibleStudents++;
    else beforeZeroEligibleStudents++;
  }

  const mandatorySkills = Array.from(
    new Set(
      jobs.flatMap((j) =>
        j.skills.filter((s) => s.isMandatory).map((s) => s.skillName),
      ),
    ),
  );

  if (students.length === 0 || jobs.length === 0 || mandatorySkills.length === 0 || effectiveMax === 0) {
    return {
      config,
      beforeEligibleStudents,
      afterEligibleStudents: beforeEligibleStudents,
      beforeZeroEligibleStudents,
      afterZeroEligibleStudents: beforeZeroEligibleStudents,
      zeroToPositiveRecovered: 0,
      studentsGainingEligibility: 0,
      additionalEligiblePairs: 0,
      totalCostInr: 0,
      totalHours: 0,
      selectedWorkshops: [],
      branchCoverage: [],
      algorithmComparison: [],
      executionTimeMs: Math.round((performance.now() - t0) * 100) / 100,
    };
  }

  // Baseline 1: Most frequently demanded mandatory skills
  const freqStart = performance.now();
  const freqSorted = mandatorySkills
    .map((sk) => ({
      sk,
      count: jobs.filter((j) => j.skills.some((r) => r.isMandatory && r.skillName === sk)).length,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, effectiveMax)
    .map((x) => x.sk);
  const freqEval = evaluateWorkshopSet(students, jobs, freqSorted, baselineJobCounts, config);
  const freqTime = Math.round((performance.now() - freqStart) * 100) / 100;

  // Baseline 2: Greedy Weighted Set Cover
  const gscStart = performance.now();
  const gscRes = optimizeBatchCohortsAndWorkshops(students, jobs, effectiveMax);
  const gscSkills = gscRes.recommendedWorkshops.map((w) => w.skillName);
  const gscEval = evaluateWorkshopSet(students, jobs, gscSkills, baselineJobCounts, config);
  const gscTime = Math.round((performance.now() - gscStart) * 100) / 100;

  // Proposed Algorithm: Synergy-aware eligibility optimization with 2-opt swap
  const propStart = performance.now();
  let bestSelected: string[] = [];
  let bestEval = evaluateWorkshopSet(students, jobs, [], baselineJobCounts, config);

  const scoreEval = (e: ReturnType<typeof evaluateWorkshopSet>) =>
    e.studentsGainingEligibility * 1000 +
    (config.prioritizeZeroEligible !== false ? e.zeroToPositiveStudents * 500 : 0) +
    e.additionalEligiblePairs * 10 -
    e.branchDisparityPct * 0.5;

  let bestScore = -1;

  // Consider single-skill additions AND 2-skill complementary pairs
  const chosen = new Set<string>();
  while (chosen.size < effectiveMax) {
    let improved = false;
    let pick: string[] = [];

    for (const sk of mandatorySkills) {
      if (chosen.has(sk)) continue;
      const trial = [...chosen, sk];
      const ev = evaluateWorkshopSet(students, jobs, trial, baselineJobCounts, config);
      const sc = scoreEval(ev);
      if (sc > bestScore) {
        bestScore = sc;
        bestEval = ev;
        pick = [sk];
        improved = true;
      }
    }

    // Check complementary pairs when room >= 2
    if (effectiveMax - chosen.size >= 2) {
      const pool = mandatorySkills.filter((sk) => !chosen.has(sk)).slice(0, 14);
      for (let i = 0; i < pool.length; i++) {
        for (let j = i + 1; j < pool.length; j++) {
          const trial = [...chosen, pool[i], pool[j]];
          const ev = evaluateWorkshopSet(students, jobs, trial, baselineJobCounts, config);
          const sc = scoreEval(ev);
          if (sc > bestScore) {
            bestScore = sc;
            bestEval = ev;
            pick = [pool[i], pool[j]];
            improved = true;
          }
        }
      }
    }

    if (!improved || pick.length === 0) break;
    for (const p of pick) chosen.add(p);
  }
  bestSelected = Array.from(chosen);

  // 2-opt local swap refinement
  for (let i = 0; i < bestSelected.length; i++) {
    for (const candidate of mandatorySkills) {
      if (bestSelected.includes(candidate)) continue;
      const trial = [...bestSelected];
      trial[i] = candidate;
      const ev = evaluateWorkshopSet(students, jobs, trial, baselineJobCounts, config);
      const sc = scoreEval(ev);
      if (sc > bestScore) {
        bestScore = sc;
        bestEval = ev;
        bestSelected = trial;
      }
    }
  }
  const propTime = Math.round((performance.now() - propStart) * 100) / 100;

  const studentNameById = new Map(students.map((s) => [s.studentId, s.name]));
  const selectedWorkshops: AdvancedWorkshopPlan[] = bestSelected.map((sk) => {
    const enrolledIds = bestEval.perWorkshopEnrollments.get(sk) ?? [];
    const impact = bestEval.perWorkshopImpact.get(sk) ?? {
      students: 0,
      zeroToPos: 0,
      pairs: 0,
      jobs: [],
    };
    return {
      skillName: sk,
      durationHours: wsHours,
      costInr: wsCost,
      seatCapacity: config.seatCapacityPerWorkshop,
      enrolledStudentIds: enrolledIds,
      enrolledStudentNames: enrolledIds.map(
        (id) => studentNameById.get(id) ?? `Student #${id}`,
      ),
      utilizationPct: Math.round(
        (enrolledIds.length / Math.max(1, config.seatCapacityPerWorkshop)) * 100,
      ),
      studentsGainingEligibility: impact.students,
      zeroToPositiveCount: impact.zeroToPos,
      additionalEligiblePairs: impact.pairs,
      impactedJobs: impact.jobs,
    };
  });

  // Branch-wise coverage summary
  const branchNames = Array.from(new Set(students.map((s) => s.branchName)));
  const branchCoverage: BranchCoverageRow[] = branchNames.map((bn) => {
    const bStudents = students.filter((s) => s.branchName === bn);
    const before = bStudents.filter((s) => (baselineJobCounts.get(s.studentId) ?? 0) > 0).length;
    const gaining = bStudents.filter((s) => bestEval.gainingStudentIds.has(s.studentId)).length;
    const after = bStudents.filter(
      (s) =>
        (baselineJobCounts.get(s.studentId) ?? 0) > 0 ||
        bestEval.gainingStudentIds.has(s.studentId),
    ).length;
    return {
      branchName: bn,
      totalStudents: bStudents.length,
      beforeEligibleStudents: before,
      afterEligibleStudents: after,
      studentsGaining: gaining,
      coverageGainPct:
        bStudents.length > 0 ? Math.round((gaining / bStudents.length) * 100) : 0,
    };
  });

  const algorithmComparison: AlgorithmComparisonRow[] = [
    {
      algorithm: "Most Frequent Skills",
      selectedSkills: freqSorted,
      studentsGainingEligibility: freqEval.studentsGainingEligibility,
      zeroToPositiveStudents: freqEval.zeroToPositiveStudents,
      additionalEligiblePairs: freqEval.additionalEligiblePairs,
      totalHours: freqSorted.length * wsHours,
      totalCostInr: freqSorted.length * wsCost,
      branchDisparityPct: freqEval.branchDisparityPct,
      executionTimeMs: freqTime,
    },
    {
      algorithm: "Greedy Weighted Set Cover",
      selectedSkills: gscSkills,
      studentsGainingEligibility: gscEval.studentsGainingEligibility,
      zeroToPositiveStudents: gscEval.zeroToPositiveStudents,
      additionalEligiblePairs: gscEval.additionalEligiblePairs,
      totalHours: gscSkills.length * wsHours,
      totalCostInr: gscSkills.length * wsCost,
      branchDisparityPct: gscEval.branchDisparityPct,
      executionTimeMs: gscTime,
    },
    {
      algorithm: "Constraint-Based Optimizer (Proposed)",
      selectedSkills: bestSelected,
      studentsGainingEligibility: bestEval.studentsGainingEligibility,
      zeroToPositiveStudents: bestEval.zeroToPositiveStudents,
      additionalEligiblePairs: bestEval.additionalEligiblePairs,
      totalHours: bestSelected.length * wsHours,
      totalCostInr: bestSelected.length * wsCost,
      branchDisparityPct: bestEval.branchDisparityPct,
      executionTimeMs: propTime,
    },
  ];

  return {
    config,
    beforeEligibleStudents,
    afterEligibleStudents: beforeEligibleStudents + bestEval.zeroToPositiveStudents,
    beforeZeroEligibleStudents,
    afterZeroEligibleStudents: Math.max(
      0,
      beforeZeroEligibleStudents - bestEval.zeroToPositiveStudents,
    ),
    zeroToPositiveRecovered: bestEval.zeroToPositiveStudents,
    studentsGainingEligibility: bestEval.studentsGainingEligibility,
    additionalEligiblePairs: bestEval.additionalEligiblePairs,
    totalCostInr: bestSelected.length * wsCost,
    totalHours: bestSelected.length * wsHours,
    selectedWorkshops,
    branchCoverage,
    algorithmComparison,
    executionTimeMs: Math.round((performance.now() - t0) * 100) / 100,
  };
}
