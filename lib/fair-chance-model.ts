import weightsData from "@/lib/fair-chance-weights.json";

export type ShortlistPriorityTier =
  | "tier_1_top_priority"
  | "tier_1_deterministic"
  | "tier_2_fair_chance"
  | "ineligible";

export type FairChanceFeatureContribution = {
  feature: string;
  label: string;
  valueText: string;
  contribution: number;
};

export type FairChanceAssessment = {
  tier: ShortlistPriorityTier;
  /** 1 = highest (grades + projects), 2 = deterministic, 3 = fair-chance exception, 4 = ineligible */
  priorityRank: 1 | 2 | 3 | 4;
  tierLabel: string;
  /** True when the candidate passed every deterministic academic/skill/policy rule */
  meetsDeterministicRules: boolean;
  /** Calibrated probability (0..1) from the trained L2 Logistic Regression model */
  modelScore: number;
  modelScorePct: number;
  /** True when a minor 10th/12th mark shortfall was offset by strong projects, skills & recovery */
  fairChanceExceptionGranted: boolean;
  /** Explanation shown to student, recruiter, and TPO */
  reason: string;
  /** Top transparent factor contributions (feature × weight) */
  factors: FairChanceFeatureContribution[];
  modelMetrics: {
    accuracy: number;
    rocAuc: number;
    f1: number;
  };
};

const FEATURE_LABELS: Record<string, string> = {
  cgpa_norm: "CGPA",
  tenth_norm: "10th Marks",
  twelfth_norm: "12th Marks",
  academic_recovery: "10th → 12th Recovery",
  zero_backlogs: "Active Backlogs",
  project_count_norm: "Projects Built",
  relevant_project_skills: "Project Skill Relevance",
  mandatory_skill_pct: "Mandatory Skill Match",
  preferred_skill_pct: "Preferred Skill Match",
  school_cutoff_deficit: "School Cutoff Gap",
};

function sigmoid(z: number): number {
  if (z > 30) return 1;
  if (z < -30) return 0;
  return 1 / (1 + Math.exp(-z));
}

export function evaluateFairChanceModel(input: {
  cgpa: number | null;
  tenthPct: number | null;
  twelfthPct: number | null;
  backlogs: number;
  projectCount: number;
  relevantProjectSkillsPct: number; // 0..1
  mandatorySkillPct: number; // 0..1
  preferredSkillPct: number; // 0..1
  /** Worst shortfall across 10th/12th cutoffs in percentage points (0 if none) */
  schoolCutoffDeficitPct: number;
  meetsDeterministicRules: boolean;
  /** True when ONLY 10th/12th percentage failed (no branch/policy/deadline/CGPA/backlog/mandatory-skill failure) */
  onlyMinorSchoolMarkFailure: boolean;
}): FairChanceAssessment {
  const cgpa = input.cgpa ?? 0;
  const tenth = input.tenthPct ?? 0;
  const twelfth = input.twelfthPct ?? 0;
  const recovery = Math.max(0, twelfth - tenth) / 100;
  const zeroBacklogs = input.backlogs === 0 ? 1 : 0;
  const projNorm = Math.min(Math.max(0, input.projectCount), 5) / 5;
  const relProj = Math.min(1, Math.max(0, input.relevantProjectSkillsPct));
  const mandPct = Math.min(1, Math.max(0, input.mandatorySkillPct));
  const prefPct = Math.min(1, Math.max(0, input.preferredSkillPct));
  const deficit = Math.min(1, Math.max(0, input.schoolCutoffDeficitPct) / 100);

  const rawValues = [
    cgpa / 10,
    tenth / 100,
    twelfth / 100,
    recovery,
    zeroBacklogs,
    projNorm,
    relProj,
    mandPct,
    prefPct,
    deficit,
  ];

  const valueTexts = [
    cgpa > 0 ? cgpa.toFixed(2) : "—",
    tenth > 0 ? `${tenth.toFixed(1)}%` : "—",
    twelfth > 0 ? `${twelfth.toFixed(1)}%` : "—",
    recovery > 0 ? `+${(recovery * 100).toFixed(1)}%` : "None",
    zeroBacklogs === 1 ? "0 backlogs" : `${input.backlogs} active`,
    `${input.projectCount} project(s)`,
    `${Math.round(relProj * 100)}%`,
    `${Math.round(mandPct * 100)}%`,
    `${Math.round(prefPct * 100)}%`,
    input.schoolCutoffDeficitPct > 0
      ? `-${input.schoolCutoffDeficitPct.toFixed(1)}%`
      : "None",
  ];

  let logit = weightsData.bias;
  const factors: FairChanceFeatureContribution[] = [];

  for (let i = 0; i < weightsData.featureNames.length; i++) {
    const fname = weightsData.featureNames[i];
    const z = (rawValues[i] - weightsData.mean[i]) / (weightsData.std[i] || 1);
    const contrib = weightsData.weights[i] * z;
    logit += contrib;
    factors.push({
      feature: fname,
      label: FEATURE_LABELS[fname] ?? fname,
      valueText: valueTexts[i],
      contribution: Math.round(contrib * 1000) / 1000,
    });
  }

  const prob = sigmoid(logit);
  const probPct = Math.round(prob * 100);
  const sortedFactors = factors
    .sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution))
    .slice(0, 6);

  const modelMetrics = {
    accuracy: weightsData.metrics.accuracy,
    rocAuc: weightsData.metrics.rocAuc,
    f1: weightsData.metrics.f1,
  };

  // Tier 1 (Highest): meets ALL deterministic criteria AND strong projects
  if (input.meetsDeterministicRules) {
    if (input.projectCount >= 1 && prob >= weightsData.topPriorityThreshold) {
      return {
        tier: "tier_1_top_priority",
        priorityRank: 1,
        tierLabel: "Top Priority · Grades + Projects",
        meetsDeterministicRules: true,
        modelScore: Math.round(prob * 1000) / 1000,
        modelScorePct: probPct,
        fairChanceExceptionGranted: false,
        reason:
          "Meets all deterministic criteria and demonstrates strong project & skill evidence. Ranked in the highest Round 1 priority band.",
        factors: sortedFactors,
        modelMetrics,
      };
    }

    return {
      tier: "tier_1_deterministic",
      priorityRank: 2,
      tierLabel: "Guaranteed Shortlist",
      meetsDeterministicRules: true,
      modelScore: Math.round(prob * 1000) / 1000,
      modelScorePct: probPct,
      fairChanceExceptionGranted: false,
      reason:
        "Meets every deterministic academic, branch, policy, and mandatory skill criterion for guaranteed Round 1 shortlisting.",
      factors: sortedFactors,
      modelMetrics,
    };
  }

  // Tier 2 (Fair-Chance Exception): ONLY minor 10th/12th mark shortfall (<= 15%),
  // strong project backing, and trained model score >= 0.62
  const canConsiderFairChance =
    input.onlyMinorSchoolMarkFailure &&
    input.schoolCutoffDeficitPct > 0 &&
    input.schoolCutoffDeficitPct <= weightsData.maxSchoolDeficitForExceptionPct &&
    input.projectCount >= 1 &&
    prob >= weightsData.fairChanceThreshold;

  if (canConsiderFairChance) {
    return {
      tier: "tier_2_fair_chance",
      priorityRank: 3,
      tierLabel: "Fair-Chance Review · Projects + Skills",
      meetsDeterministicRules: false,
      modelScore: Math.round(prob * 1000) / 1000,
      modelScorePct: probPct,
      fairChanceExceptionGranted: true,
      reason: `Missed a historical school-mark cutoff by ${input.schoolCutoffDeficitPct.toFixed(1)}%, but qualifies for Round 1 fair-chance review based on strong projects, recovery, and skill alignment (model score ${probPct}%). Ranked below candidates who satisfy all deterministic rules.`,
      factors: sortedFactors,
      modelMetrics,
    };
  }

  return {
    tier: "ineligible",
    priorityRank: 4,
    tierLabel: "Not Eligible",
    meetsDeterministicRules: false,
    modelScore: Math.round(prob * 1000) / 1000,
    modelScorePct: probPct,
    fairChanceExceptionGranted: false,
    reason: input.onlyMinorSchoolMarkFailure
      ? `School-mark shortfall (${input.schoolCutoffDeficitPct.toFixed(1)}%) was not offset by enough project/skill evidence (score ${probPct}%, threshold ${Math.round(weightsData.fairChanceThreshold * 100)}%).`
      : "Does not meet one or more core requirements (branch, CGPA, backlogs, deadline, policy, or mandatory skills).",
    factors: sortedFactors,
    modelMetrics,
  };
}
