import {
  DEFAULT_HOURS_PER_LEVEL,
  estimateSkillLearningHours,
  evaluateJobEligibility,
  type PlacementPolicyConfig,
  type SkillLearningCostMap,
  type SkillPrerequisiteEdge,
  type StudentEligibilityProfile,
  type StudentSkillEntry,
} from "@/lib/eligibility";

export type OptimizerJobInput = {
  id: number;
  title: string;
  companyName: string;
  ctc: string | null;
  deadline: Date | string;
  allowedBranches: number[];
  allowedBranchNames?: string[];
  rules: {
    minCgpa: string | null;
    minTenthPct: string | null;
    minTwelfthPct: string | null;
    maxBacklogs: number | null;
  } | null;
  requiredSkills: {
    skillId: number;
    skillName: string;
    isMandatory: boolean;
    minimumProficiency: number;
  }[];
};

export type OptimizationMode = "job_count" | "salary_weighted";

export type OptimizationOptions = {
  learningBudgetHours: number;
  dailyLearningHours: number;
  mode: OptimizationMode;
  prerequisites?: SkillPrerequisiteEdge[];
  learningCosts?: SkillLearningCostMap;
  /** Optional flags for research ablation experiments */
  useDeadlineAwareness?: boolean;
  usePrerequisites?: boolean;
  useComplementaryCombinations?: boolean;
  useCostTieBreak?: boolean;
  nowMs?: number;
};

export type ScheduledSkillStep = {
  sequenceOrder: number;
  skillId: number;
  skillName: string;
  fromLevel: number;
  targetLevel: number;
  estimatedHours: number;
  isPrerequisite: boolean;
  startDay: number;
  endDay: number;
  estimatedCompletionDate: string;
  unlockedJobIds: number[];
  /** Always false: study plans represent projected, NOT verified eligibility */
  isVerified: false;
};

export type UnlockedJobSummary = {
  jobId: number;
  title: string;
  companyName: string;
  ctc: number | null;
  deadline: string;
  requiredSkillsAdded: string[];
  completionDay: number;
  daysBeforeDeadline: number;
};

export type InaccessibleJobSummary = {
  jobId: number;
  title: string;
  companyName: string;
  ctc: number | null;
  reasonCategory: string;
  reasons: string[];
};

export type LearningRoadmapResult = {
  algorithmUsed: "exact_branch_and_bound" | "synergy_greedy_fallback";
  mode: OptimizationMode;
  learningBudgetHours: number;
  dailyLearningHours: number;
  currentEligibleCount: number;
  potentialEligibleCount: number;
  additionalOpportunities: number;
  totalEstimatedHours: number;
  estimatedDaysToComplete: number;
  objectiveScore: number;
  packageRangeMin: number | null;
  packageRangeMax: number | null;
  recommendedSequence: ScheduledSkillStep[];
  newlyEligibleJobs: UnlockedJobSummary[];
  alreadyEligibleJobs: { jobId: number; title: string; companyName: string; ctc: number | null }[];
  inaccessibleJobs: InaccessibleJobSummary[];
  executionTimeMs: number;
};

type CandidateSkillUnit = {
  skillId: number;
  skillName: string;
  fromLevel: number;
  targetLevel: number;
  estimatedHours: number;
  isPrerequisite: boolean;
  prerequisiteIds: number[];
};

/**
 * Returns prerequisite-closed dependency set (topological order) for a target skill.
 */
function buildPrerequisiteClosure(
  skillId: number,
  prereqMap: Map<number, SkillPrerequisiteEdge[]>,
  currentLevels: Map<number, number>,
  neededLevel: Map<number, number>,
  usePrerequisites: boolean,
  visited = new Set<number>(),
): { ids: number[]; requiredLevels: Map<number, number> } {
  const reqLevels = new Map<number, number>();
  const order: number[] = [];

  function dfs(id: number, minLvl: number) {
    const prev = reqLevels.get(id) ?? 0;
    if (minLvl > prev) reqLevels.set(id, minLvl);
    if (visited.has(id)) return;
    visited.add(id);

    if (usePrerequisites) {
      const edges = prereqMap.get(id) ?? [];
      for (const e of edges) {
        const cur = currentLevels.get(e.prerequisiteSkillId) ?? 0;
        if (cur < e.minRequiredLevel) {
          dfs(e.prerequisiteSkillId, e.minRequiredLevel);
        }
      }
    }
    if ((currentLevels.get(id) ?? 0) < (reqLevels.get(id) ?? 0)) {
      order.push(id);
    }
  }

  dfs(skillId, neededLevel.get(skillId) ?? 1);
  return { ids: order, requiredLevels: reqLevels };
}

function scheduleSkillsTopologically(
  selectedUnits: CandidateSkillUnit[],
  prereqEdges: SkillPrerequisiteEdge[],
  dailyHours: number,
  nowMs: number,
  jobReqsBySkill: Map<number, number[]>,
  usePrerequisites: boolean,
): ScheduledSkillStep[] {
  const unitMap = new Map(selectedUnits.map((u) => [u.skillId, u]));
  const inDegree = new Map<number, number>();
  const adj = new Map<number, number[]>();

  for (const u of selectedUnits) {
    inDegree.set(u.skillId, 0);
    adj.set(u.skillId, []);
  }

  if (usePrerequisites) {
    for (const e of prereqEdges) {
      if (unitMap.has(e.skillId) && unitMap.has(e.prerequisiteSkillId)) {
        adj.get(e.prerequisiteSkillId)!.push(e.skillId);
        inDegree.set(e.skillId, (inDegree.get(e.skillId) ?? 0) + 1);
      }
    }
  }

  // Kahn's topological sort prioritizing higher unlock count & shorter hours
  const queue = selectedUnits
    .filter((u) => (inDegree.get(u.skillId) ?? 0) === 0)
    .sort(
      (a, b) =>
        (jobReqsBySkill.get(b.skillId)?.length ?? 0) -
          (jobReqsBySkill.get(a.skillId)?.length ?? 0) ||
        a.estimatedHours - b.estimatedHours,
    );

  const ordered: CandidateSkillUnit[] = [];
  while (queue.length > 0) {
    const next = queue.shift()!;
    ordered.push(next);
    for (const dep of adj.get(next.skillId) ?? []) {
      const deg = (inDegree.get(dep) ?? 1) - 1;
      inDegree.set(dep, deg);
      if (deg === 0) {
        const depUnit = unitMap.get(dep);
        if (depUnit) queue.push(depUnit);
      }
    }
    queue.sort(
      (a, b) =>
        (jobReqsBySkill.get(b.skillId)?.length ?? 0) -
          (jobReqsBySkill.get(a.skillId)?.length ?? 0) ||
        a.estimatedHours - b.estimatedHours,
    );
  }

  // Fallback for any remaining items
  for (const u of selectedUnits) {
    if (!ordered.some((o) => o.skillId === u.skillId)) ordered.push(u);
  }

  let cumulativeHours = 0;
  return ordered.map((u, idx) => {
    const startDay = Math.floor(cumulativeHours / dailyHours) + 1;
    cumulativeHours += u.estimatedHours;
    const endDay = Math.max(startDay, Math.ceil(cumulativeHours / dailyHours));
    const completionDate = new Date(nowMs + endDay * 86_400_000)
      .toISOString()
      .slice(0, 10);

    return {
      sequenceOrder: idx + 1,
      skillId: u.skillId,
      skillName: u.skillName,
      fromLevel: u.fromLevel,
      targetLevel: u.targetLevel,
      estimatedHours: u.estimatedHours,
      isPrerequisite: u.isPrerequisite,
      startDay,
      endDay,
      estimatedCompletionDate: completionDate,
      unlockedJobIds: jobReqsBySkill.get(u.skillId) ?? [],
      isVerified: false,
    };
  });
}

/**
 * Primary Module 2 Optimizer:
 * Finds the minimum combination of skills unlocking the maximum number of jobs
 * (or maximum salary-weighted CTC) under budget, prerequisite, academic, policy,
 * and deadline constraints.
 *
 * Uses exact Branch-and-Bound for complementary skill combinations (<= 20 skills)
 * and falls back to synergy-aware greedy for larger instances.
 */
export function optimizeStudentLearningRoadmap(
  studentProfile: StudentEligibilityProfile & { policy?: PlacementPolicyConfig },
  studentSkills: StudentSkillEntry[],
  jobs: OptimizerJobInput[],
  options: OptimizationOptions,
): LearningRoadmapResult {
  const t0 = performance.now();
  const budget = Math.max(0, options.learningBudgetHours);
  const dailyHours = Math.max(0.5, options.dailyLearningHours || 2.5);
  const useDeadline = options.useDeadlineAwareness ?? true;
  const usePrereqs = options.usePrerequisites ?? true;
  const useSynergy = options.useComplementaryCombinations ?? true;
  const useCostTieBreak = options.useCostTieBreak ?? true;
  const nowMs = options.nowMs ?? Date.now();
  const prereqEdges = options.prerequisites ?? [];

  const currentLevels = new Map(studentSkills.map((s) => [s.skillId, s.proficiency]));
  const prereqMap = new Map<number, SkillPrerequisiteEdge[]>();
  const skillNameMap = new Map<number, string>();
  for (const e of prereqEdges) {
    skillNameMap.set(e.skillId, e.skillName);
    skillNameMap.set(e.prerequisiteSkillId, e.prerequisiteSkillName);
    const arr = prereqMap.get(e.skillId) ?? [];
    arr.push(e);
    prereqMap.set(e.skillId, arr);
  }
  for (const j of jobs) {
    for (const r of j.requiredSkills) {
      skillNameMap.set(r.skillId, r.skillName);
    }
  }

  const alreadyEligibleJobs: { jobId: number; title: string; companyName: string; ctc: number | null }[] = [];
  const inaccessibleJobs: InaccessibleJobSummary[] = [];

  type UnlockableJob = {
    job: OptimizerJobInput;
    weight: number;
    ctcNum: number | null;
    daysUntilDeadline: number;
    /** Direct mandatory missing skills required for this job */
    missingMandatory: { skillId: number; skillName: string; targetLevel: number; fromLevel: number }[];
    /** Full prerequisite-closed required skill set (skillId -> targetLevel) */
    requiredClosure: Map<number, number>;
  };

  const unlockableJobs: UnlockableJob[] = [];

  for (const j of jobs) {
    const evalRes = evaluateJobEligibility(
      { ...studentProfile, dailyLearningHours: dailyHours },
      studentSkills,
      {
        ctc: j.ctc,
        deadline: j.deadline,
        allowedBranches: j.allowedBranches,
        allowedBranchNames: j.allowedBranchNames,
        rules: j.rules,
        requiredSkills: j.requiredSkills,
        prerequisites: usePrereqs ? prereqEdges : [],
        learningCosts: options.learningCosts,
      },
    );

    const ctcNum = j.ctc && Number.isFinite(Number(j.ctc)) ? Number(j.ctc) : null;

    if (evalRes.isEligible) {
      alreadyEligibleJobs.push({
        jobId: j.id,
        title: j.title,
        companyName: j.companyName,
        ctc: ctcNum,
      });
      continue;
    }

    if (evalRes.hasHardBlocker) {
      inaccessibleJobs.push({
        jobId: j.id,
        title: j.title,
        companyName: j.companyName,
        ctc: ctcNum,
        reasonCategory: evalRes.nonResolvableConstraints[0]?.type ?? "academic_restriction",
        reasons: evalRes.nonResolvableConstraints.map((c) => c.label),
      });
      continue;
    }

    const missingMandatory = evalRes.skillGaps
      .filter((g) => g.isMandatory)
      .map((g) => ({
        skillId: g.skillId,
        skillName: g.skillName,
        targetLevel: g.requiredProficiency,
        fromLevel: g.currentProficiency,
      }));

    if (missingMandatory.length === 0) {
      // Blocked solely by missing profile info (e.g., CGPA blank)
      inaccessibleJobs.push({
        jobId: j.id,
        title: j.title,
        companyName: j.companyName,
        ctc: ctcNum,
        reasonCategory: "missing_information",
        reasons: evalRes.actionableConstraints.map((c) => c.label),
      });
      continue;
    }

    // Build prerequisite closure for this job
    const closureLevels = new Map<number, number>();
    for (const m of missingMandatory) {
      const sub = buildPrerequisiteClosure(
        m.skillId,
        prereqMap,
        currentLevels,
        new Map([[m.skillId, m.targetLevel]]),
        usePrereqs,
      );
      for (const [sid, lvl] of sub.requiredLevels.entries()) {
        if ((currentLevels.get(sid) ?? 0) < lvl) {
          closureLevels.set(sid, Math.max(closureLevels.get(sid) ?? 0, lvl));
        }
      }
    }

    const daysUntilDeadline = Math.max(
      0,
      Math.floor((new Date(j.deadline).getTime() - nowMs) / 86_400_000),
    );
    const totalClosureHours = Array.from(closureLevels.entries()).reduce(
      (sum, [sid, lvl]) =>
        sum +
        estimateSkillLearningHours(
          sid,
          currentLevels.get(sid) ?? 0,
          lvl,
          options.learningCosts,
        ),
      0,
    );

    // Filter out jobs mathematically impossible within budget or before deadline
    if (totalClosureHours > budget) {
      inaccessibleJobs.push({
        jobId: j.id,
        title: j.title,
        companyName: j.companyName,
        ctc: ctcNum,
        reasonCategory: "budget_exceeded",
        reasons: [
          `Requires ~${totalClosureHours}h (exceeds your ${budget}h learning budget)`,
        ],
      });
      continue;
    }

    if (useDeadline && totalClosureHours > daysUntilDeadline * dailyHours) {
      inaccessibleJobs.push({
        jobId: j.id,
        title: j.title,
        companyName: j.companyName,
        ctc: ctcNum,
        reasonCategory: "deadline_restriction",
        reasons: [
          `Needs ~${totalClosureHours}h, but only ${Math.round(daysUntilDeadline * dailyHours)}h available before deadline (${daysUntilDeadline}d)`,
        ],
      });
      continue;
    }

    const weight =
      options.mode === "salary_weighted"
        ? Math.max(1, (ctcNum ?? 500_000) / 100_000)
        : 1;

    unlockableJobs.push({
      job: j,
      weight,
      ctcNum,
      daysUntilDeadline,
      missingMandatory,
      requiredClosure: closureLevels,
    });
  }

  // Build candidate skill pool from unlockable jobs
  const candidateMap = new Map<number, CandidateSkillUnit>();
  const directMandatoryIds = new Set<number>();

  for (const uj of unlockableJobs) {
    for (const m of uj.missingMandatory) directMandatoryIds.add(m.skillId);
    for (const [sid, lvl] of uj.requiredClosure.entries()) {
      const cur = currentLevels.get(sid) ?? 0;
      const existing = candidateMap.get(sid);
      const targetLevel = existing ? Math.max(existing.targetLevel, lvl) : lvl;
      const est = estimateSkillLearningHours(sid, cur, targetLevel, options.learningCosts);
      const prereqIds = usePrereqs
        ? (prereqMap.get(sid) ?? [])
            .filter((e) => (currentLevels.get(e.prerequisiteSkillId) ?? 0) < e.minRequiredLevel)
            .map((e) => e.prerequisiteSkillId)
        : [];
      candidateMap.set(sid, {
        skillId: sid,
        skillName: skillNameMap.get(sid) ?? `Skill #${sid}`,
        fromLevel: cur,
        targetLevel,
        estimatedHours: est || DEFAULT_HOURS_PER_LEVEL,
        isPrerequisite: !directMandatoryIds.has(sid),
        prerequisiteIds: prereqIds,
      });
    }
  }

  // Refresh prerequisite flag now that directMandatoryIds is complete
  for (const unit of candidateMap.values()) {
    unit.isPrerequisite = !directMandatoryIds.has(unit.skillId);
  }

  const candidates = Array.from(candidateMap.values()).sort(
    (a, b) => a.estimatedHours - b.estimatedHours,
  );

  // Helper: evaluate a chosen skill bitmask/set respecting deadline feasibility
  function evaluateSelection(selectedIds: Set<number>): {
    score: number;
    unlocked: UnlockableJob[];
    hours: number;
  } {
    let hours = 0;
    for (const sid of selectedIds) {
      hours += candidateMap.get(sid)?.estimatedHours ?? 0;
    }
    if (hours > budget) return { score: -1, unlocked: [], hours };

    // Verify all prerequisites of selected skills are included
    if (usePrereqs) {
      for (const sid of selectedIds) {
        for (const pId of candidateMap.get(sid)?.prerequisiteIds ?? []) {
          if (!selectedIds.has(pId)) {
            return { score: -1, unlocked: [], hours };
          }
        }
      }
    }

    const unlocked: UnlockableJob[] = [];
    let score = 0;
    for (const uj of unlockableJobs) {
      let ok = true;
      let jobHours = 0;
      for (const [sid] of uj.requiredClosure.entries()) {
        if (!selectedIds.has(sid)) {
          ok = false;
          break;
        }
        jobHours += candidateMap.get(sid)?.estimatedHours ?? 0;
      }
      if (!ok) continue;
      if (useDeadline && jobHours > uj.daysUntilDeadline * dailyHours) continue;
      unlocked.push(uj);
      score += uj.weight;
    }
    return { score, unlocked, hours };
  }

  let bestIds = new Set<number>();
  let bestScore = 0;
  let bestHours = 0;
  let algorithmUsed: LearningRoadmapResult["algorithmUsed"] = "exact_branch_and_bound";

  const canRunExact = useSynergy && candidates.length <= 18;

  if (canRunExact && candidates.length > 0 && unlockableJobs.length > 0) {
    // Exact Branch-and-Bound over candidate skills
    const n = candidates.length;
    const jobMasks = unlockableJobs.map((uj) => {
      let mask = 0;
      for (const [sid] of uj.requiredClosure.entries()) {
        const idx = candidates.findIndex((c) => c.skillId === sid);
        if (idx >= 0) mask |= 1 << idx;
      }
      return mask;
    });
    const hoursArr = candidates.map((c) => c.estimatedHours);
    const totalRemainingWeight = new Array<number>(n + 1).fill(0);
    const maxPossibleScore = unlockableJobs.reduce((s, j) => s + j.weight, 0);

    // Precompute suffix upper bound mask (all remaining bits available)
    function upperBoundScore(chosenMask: number, idx: number, remBudget: number): number {
      const availMask = chosenMask | (((1 << n) - 1) ^ ((1 << idx) - 1));
      let ub = 0;
      for (let j = 0; j < unlockableJobs.length; j++) {
        if ((jobMasks[j] & availMask) === jobMasks[j]) {
          // Cheap cost check for missing bits
          const missingMask = jobMasks[j] & ~chosenMask;
          let need = 0;
          let tmp = missingMask;
          while (tmp) {
            const bit = tmp & -tmp;
            const bIdx = Math.log2(bit) | 0;
            need += hoursArr[bIdx];
            tmp ^= bit;
          }
          if (need <= remBudget) ub += unlockableJobs[j].weight;
        }
      }
      return ub;
    }

    let bestMask = 0;
    bestScore = 0;
    bestHours = Infinity;
    const deadlineLimitCheck = maxPossibleScore >= 0;

    // Quick greedy seed so pruning starts tight
    let seedMask = 0;
    let seedHours = 0;
    for (const uj of [...unlockableJobs].sort((a, b) => b.weight - a.weight)) {
      const m = jobMasks[unlockableJobs.indexOf(uj)];
      const addMask = m & ~seedMask;
      let addHrs = 0;
      let tmp = addMask;
      while (tmp) {
        const bit = tmp & -tmp;
        addHrs += hoursArr[Math.log2(bit) | 0];
        tmp ^= bit;
      }
      if (seedHours + addHrs <= budget) {
        seedMask |= addMask;
        seedHours += addHrs;
      }
    }
    if (deadlineLimitCheck && seedMask > 0) {
      let s = 0;
      for (let j = 0; j < unlockableJobs.length; j++) {
        if ((jobMasks[j] & seedMask) === jobMasks[j]) s += unlockableJobs[j].weight;
      }
      bestMask = seedMask;
      bestScore = s;
      bestHours = seedHours;
    }

    const totalNodesLimit = 250_000;
    let visitedNodes = 0;

    function dfs(idx: number, mask: number, usedHours: number) {
      visitedNodes++;
      if (visitedNodes > totalNodesLimit) return;

      let curScore = 0;
      for (let j = 0; j < unlockableJobs.length; j++) {
        if ((jobMasks[j] & mask) === jobMasks[j]) {
          curScore += unlockableJobs[j].weight;
        }
      }

      if (
        curScore > bestScore + 1e-9 ||
        (Math.abs(curScore - bestScore) <= 1e-9 &&
          useCostTieBreak &&
          usedHours < bestHours)
      ) {
        bestScore = curScore;
        bestHours = usedHours;
        bestMask = mask;
      }

      if (idx === n) return;
      const ub = upperBoundScore(mask, idx, budget - usedHours);
      if (ub < bestScore - 1e-9) return;
      if (Math.abs(ub - bestScore) <= 1e-9 && (!useCostTieBreak || usedHours >= bestHours)) {
        return;
      }

      // Branch 1: Include skill idx if fits in budget
      const nextHours = usedHours + hoursArr[idx];
      if (nextHours <= budget) {
        dfs(idx + 1, mask | (1 << idx), nextHours);
      }

      // Branch 2: Exclude skill idx
      dfs(idx + 1, mask, usedHours);
    }

    if (candidates.length > 0) {
      void totalRemainingWeight;
      dfs(0, 0, 0);
    }

    bestIds = new Set<number>();
    for (let i = 0; i < n; i++) {
      if ((bestMask & (1 << i)) !== 0) {
        bestIds.add(candidates[i].skillId);
      }
    }

    // Prune any redundant skill whose removal preserves the same bestScore
    if (useCostTieBreak) {
      for (const sid of Array.from(bestIds)) {
        const trial = new Set(bestIds);
        trial.delete(sid);
        const res = evaluateSelection(trial);
        if (res.score >= bestScore - 1e-9 && res.hours < bestHours) {
          bestIds = trial;
          bestHours = res.hours;
        }
      }
    }
  } else {
    // Synergy-aware greedy heuristic fallback (also used when useSynergy=false for ablation)
    algorithmUsed = "synergy_greedy_fallback";
    const chosen = new Set<number>();
    let usedHours = 0;

    while (true) {
      let bestGain = -1;
      let bestRatio = -1;
      let bestAdd: number[] = [];
      let bestAddHours = 0;

      if (useSynergy) {
        // Pick the best unchosen job closure that fits remaining budget (handles SQL+Python combos!)
        for (const uj of unlockableJobs) {
          const toAdd = Array.from(uj.requiredClosure.keys()).filter(
            (sid) => !chosen.has(sid),
          );
          if (toAdd.length === 0) continue;
          const addHrs = toAdd.reduce(
            (sum, sid) => sum + (candidateMap.get(sid)?.estimatedHours ?? 0),
            0,
          );
          if (usedHours + addHrs > budget) continue;

          const trial = new Set([...chosen, ...toAdd]);
          const res = evaluateSelection(trial);
          const gain = res.score - bestScore;
          const ratio = gain / Math.max(0.5, addHrs);
          if (gain > 0 && ratio > bestRatio) {
            bestRatio = ratio;
            bestGain = gain;
            bestAdd = toAdd;
            bestAddHours = addHrs;
          }
        }
      } else {
        // Single-skill greedy (ablation baseline: misses complementary combos!)
        for (const unit of candidates) {
          if (chosen.has(unit.skillId)) continue;
          if (usedHours + unit.estimatedHours > budget) continue;
          const trial = new Set([...chosen, unit.skillId]);
          const res = evaluateSelection(trial);
          const gain = res.score - bestScore;
          const ratio = gain / Math.max(0.5, unit.estimatedHours);
          if (ratio > bestRatio) {
            bestRatio = ratio;
            bestGain = gain;
            bestAdd = [unit.skillId];
            bestAddHours = unit.estimatedHours;
          }
        }
      }

      if (bestAdd.length === 0 || bestGain <= 0) break;
      for (const sid of bestAdd) chosen.add(sid);
      usedHours += bestAddHours;
      bestScore = evaluateSelection(chosen).score;
      bestHours = usedHours;
    }

    bestIds = chosen;
  }

  const finalEval = evaluateSelection(bestIds);
  const selectedUnits = Array.from(bestIds)
    .map((sid) => candidateMap.get(sid))
    .filter((u): u is CandidateSkillUnit => Boolean(u));

  const jobReqsBySkill = new Map<number, number[]>();
  for (const uj of finalEval.unlocked) {
    for (const sid of uj.requiredClosure.keys()) {
      const arr = jobReqsBySkill.get(sid) ?? [];
      arr.push(uj.job.id);
      jobReqsBySkill.set(sid, arr);
    }
  }

  const recommendedSequence = scheduleSkillsTopologically(
    selectedUnits,
    prereqEdges,
    dailyHours,
    nowMs,
    jobReqsBySkill,
    usePrereqs,
  );

  const stepBySkill = new Map(recommendedSequence.map((s) => [s.skillId, s]));

  const newlyEligibleJobs: UnlockedJobSummary[] = finalEval.unlocked.map((uj) => {
    const completionDay = Math.max(
      0,
      ...Array.from(uj.requiredClosure.keys()).map(
        (sid) => stepBySkill.get(sid)?.endDay ?? 0,
      ),
    );
    return {
      jobId: uj.job.id,
      title: uj.job.title,
      companyName: uj.job.companyName,
      ctc: uj.ctcNum,
      deadline: new Date(uj.job.deadline).toISOString(),
      requiredSkillsAdded: Array.from(uj.requiredClosure.keys()).map(
        (sid) => skillNameMap.get(sid) ?? `Skill #${sid}`,
      ),
      completionDay,
      daysBeforeDeadline: uj.daysUntilDeadline - completionDay,
    };
  });

  const unlockedCtcs = newlyEligibleJobs
    .map((j) => j.ctc)
    .filter((n): n is number => n !== null && n > 0);
  const totalEstimatedHours = selectedUnits.reduce(
    (s, u) => s + u.estimatedHours,
    0,
  );

  return {
    algorithmUsed,
    mode: options.mode,
    learningBudgetHours: budget,
    dailyLearningHours: dailyHours,
    currentEligibleCount: alreadyEligibleJobs.length,
    potentialEligibleCount: alreadyEligibleJobs.length + newlyEligibleJobs.length,
    additionalOpportunities: newlyEligibleJobs.length,
    totalEstimatedHours,
    estimatedDaysToComplete: Math.ceil(totalEstimatedHours / dailyHours),
    objectiveScore: Math.round(finalEval.score * 100) / 100,
    packageRangeMin: unlockedCtcs.length > 0 ? Math.min(...unlockedCtcs) : null,
    packageRangeMax: unlockedCtcs.length > 0 ? Math.max(...unlockedCtcs) : null,
    recommendedSequence,
    newlyEligibleJobs: newlyEligibleJobs.sort(
      (a, b) => (b.ctc ?? 0) - (a.ctc ?? 0),
    ),
    alreadyEligibleJobs,
    inaccessibleJobs,
    executionTimeMs: Math.round((performance.now() - t0) * 100) / 100,
  };
}
