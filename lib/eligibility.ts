import {
  evaluateFairChanceModel,
  type FairChanceAssessment,
} from "@/lib/fair-chance-model";

export type PlacementPolicyConfig = {
  minCtcMultiplier: number; // e.g. 1.0 or 1.5
  maxAcceptedOffers: number; // e.g. 2
  allowSameCtcUpgrade: boolean;
};

export type ConstraintCategory =
  | "actionable_skill_gap"
  | "academic_restriction"
  | "branch_restriction"
  | "placement_policy_restriction"
  | "deadline_restriction"
  | "prerequisite_restriction"
  | "missing_information";

export type EligibilityConstraint = {
  type: ConstraintCategory;
  label: string;
  requiredValue: string;
  currentValue: string;
  difference: string;
  explanation: string;
  recommendedAction: string;
  estimatedHours: number;
  feasibleBeforeDeadline: boolean;
  isActionable: boolean;
  skillId?: number;
  skillName?: string;
  targetProficiency?: number;
  currentProficiency?: number;
  prerequisiteOf?: string;
};

export type SkillPrerequisiteEdge = {
  skillId: number;
  skillName: string;
  prerequisiteSkillId: number;
  prerequisiteSkillName: string;
  minRequiredLevel: number;
};

export type SkillLearningCostMap = Map<string, number>; // key: `${skillId}:${from}:${to}` or `${skillId}`

export type StudentEligibilityProfile = {
  branchId: number;
  cgpa: string | null;
  tenthPct: string | null;
  twelfthPct: string | null;
  backlogs: number;
  /** Highest annual CTC (in INR) from an accepted offer or hired application */
  acceptedPackageCtc?: number | null;
  acceptedOfferCount?: number;
  policy?: PlacementPolicyConfig;
  /** Application status for THIS specific job if already applied */
  existingApplicationStatus?: string | null;
  /** Optional daily learning capacity for deadline feasibility checks */
  dailyLearningHours?: number;
  /** Number of verified/saved projects built by the student */
  projectCount?: number;
  /** Fraction (0..1) of job skills supported by project evidence */
  relevantProjectSkillsPct?: number;
};

export type JobEligibilityInput = {
  ctc?: string | null;
  deadline?: Date | string | null;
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
  prerequisites?: SkillPrerequisiteEdge[];
  learningCosts?: SkillLearningCostMap;
};

export type StudentSkillEntry = {
  skillId: number;
  proficiency: number;
};

export type SkillGap = {
  skillId: number;
  skillName: string;
  isMandatory: boolean;
  requiredProficiency: number;
  currentProficiency: number;
  estimatedHours?: number;
};

export type MinimalImprovementItem = {
  skillId: number;
  skillName: string;
  fromLevel: number;
  toLevel: number;
  estimatedHours: number;
  isPrerequisite: boolean;
};

export type EligibilityResult = {
  isEligible: boolean;
  /** True when the student has already been hired/accepted for this specific job */
  alreadyHired: boolean;
  missingCriteria: string[];
  skillGaps: SkillGap[];
  matchedSkillsCount: number;
  /** Positive/zero delta above student's accepted package when already placed */
  packageUpgradeDelta: number | null;
  /** Structured explanation for every failed constraint */
  constraints: EligibilityConstraint[];
  actionableConstraints: EligibilityConstraint[];
  nonResolvableConstraints: EligibilityConstraint[];
  /** True when at least one non-actionable hard restriction blocks this job */
  hasHardBlocker: boolean;
  /** Minimal skill/prerequisite actions needed (empty if hard-blocked!) */
  minimalImprovementSet: MinimalImprovementItem[];
  estimatedResolutionHours: number;
  availableHoursBeforeDeadline: number | null;
  deadlineFeasible: boolean;
  /** True when ALL deterministic criteria passed (without needing a fair-chance exception) */
  meetsDeterministicRules: boolean;
  /** Two-tier fair-chance ML priority assessment (grades + projects > deterministic > fair-chance exception) */
  fairChance: FairChanceAssessment;
};

export const DEFAULT_HOURS_PER_LEVEL = 6;

export function estimateSkillLearningHours(
  skillId: number,
  fromLevel: number,
  toLevel: number,
  costs?: SkillLearningCostMap,
): number {
  const from = Math.max(0, Math.min(5, Math.floor(fromLevel)));
  const to = Math.max(0, Math.min(5, Math.floor(toLevel)));
  if (to <= from) return 0;

  if (costs) {
    const exact = costs.get(`${skillId}:${from}:${to}`);
    if (exact !== undefined && exact > 0) return exact;

    let stepTotal = 0;
    let allStepsFound = true;
    for (let lvl = from; lvl < to; lvl++) {
      const step = costs.get(`${skillId}:${lvl}:${lvl + 1}`);
      if (step !== undefined && step > 0) {
        stepTotal += step;
      } else {
        allStepsFound = false;
        break;
      }
    }
    if (allStepsFound && stepTotal > 0) return stepTotal;

    const perSkill = costs.get(`${skillId}`);
    if (perSkill !== undefined && perSkill > 0) {
      return Math.max(1, Math.round(perSkill * (to - from)));
    }
  }

  return (to - from) * DEFAULT_HOURS_PER_LEVEL;
}

export function evaluateJobEligibility(
  studentProfile: StudentEligibilityProfile,
  studentSkills: StudentSkillEntry[],
  jobData: JobEligibilityInput,
): EligibilityResult {
  const missingCriteria: string[] = [];
  const constraints: EligibilityConstraint[] = [];
  const r = jobData.rules;
  let packageUpgradeDelta: number | null = null;
  const alreadyHired = studentProfile.existingApplicationStatus === "hired";

  const dailyHours = Math.max(0.5, studentProfile.dailyLearningHours ?? 2.5);
  const nowMs = Date.now();
  const deadlineMs = jobData.deadline ? new Date(jobData.deadline).getTime() : null;
  const daysRemaining =
    deadlineMs !== null && Number.isFinite(deadlineMs)
      ? Math.floor((deadlineMs - nowMs) / (1000 * 60 * 60 * 24))
      : null;
  const availableHoursBeforeDeadline =
    daysRemaining !== null ? Math.max(0, daysRemaining * dailyHours) : null;

  const isExpired = deadlineMs !== null && Number.isFinite(deadlineMs) && deadlineMs < nowMs;

  if (isExpired && !alreadyHired) {
    const label = "Application deadline passed";
    missingCriteria.push(label);
    constraints.push({
      type: "deadline_restriction",
      label,
      requiredValue: `Before ${new Date(deadlineMs!).toLocaleDateString()}`,
      currentValue: `Closed (${Math.abs(daysRemaining ?? 0)}d ago)`,
      difference: `${Math.abs(daysRemaining ?? 0)} day(s) past deadline`,
      explanation:
        "Applications for this posting have closed and new submissions are no longer accepted.",
      recommendedAction:
        "Focus preparation on open drives with upcoming deadlines.",
      estimatedHours: 0,
      feasibleBeforeDeadline: false,
      isActionable: false,
    });
  }

  // DB-driven placement policy check (SKIP if student is ALREADY hired for THIS exact job!)
  const policy: PlacementPolicyConfig = studentProfile.policy ?? {
    minCtcMultiplier: 1.0,
    maxAcceptedOffers: 2,
    allowSameCtcUpgrade: true,
  };
  const acceptedCtc = studentProfile.acceptedPackageCtc ?? null;
  const acceptedCount = studentProfile.acceptedOfferCount ?? (acceptedCtc ? 1 : 0);

  if (!alreadyHired) {
    if (acceptedCount >= policy.maxAcceptedOffers) {
      const label = `Offer limit reached (${acceptedCount}/${policy.maxAcceptedOffers} accepted offers)`;
      missingCriteria.push(label);
      constraints.push({
        type: "placement_policy_restriction",
        label,
        requiredValue: `< ${policy.maxAcceptedOffers} accepted offer(s)`,
        currentValue: `${acceptedCount} accepted`,
        difference: `${acceptedCount - policy.maxAcceptedOffers + 1} over cap`,
        explanation:
          "Campus placement policy limits how many offers a single student may hold.",
        recommendedAction:
          "Contact the placement cell if you need a policy exception.",
        estimatedHours: 0,
        feasibleBeforeDeadline: false,
        isActionable: false,
      });
    } else if (acceptedCtc !== null && acceptedCtc > 0) {
      const minRequiredCtc = Math.round(acceptedCtc * policy.minCtcMultiplier);
      const targetCtc = jobData.ctc ? Number(jobData.ctc) : null;
      if (targetCtc === null || !Number.isFinite(targetCtc)) {
        const label = `Already placed at ₹${acceptedCtc.toLocaleString()} — package not disclosed`;
        missingCriteria.push(label);
        constraints.push({
          type: "missing_information",
          label,
          requiredValue: `${policy.allowSameCtcUpgrade ? "≥" : ">"} ₹${minRequiredCtc.toLocaleString()}`,
          currentValue: "CTC not disclosed",
          difference: "Unknown package",
          explanation:
            "Because you already hold an accepted offer, upgrade eligibility requires a disclosed CTC.",
          recommendedAction:
            "Ask the recruiter or placement cell to verify the CTC for this role.",
          estimatedHours: 0,
          feasibleBeforeDeadline: false,
          isActionable: false,
        });
      } else if (
        policy.allowSameCtcUpgrade
          ? targetCtc < minRequiredCtc
          : targetCtc <= minRequiredCtc
      ) {
        const diff = Math.max(0, minRequiredCtc - targetCtc);
        const label = `Policy requires ${policy.allowSameCtcUpgrade ? "≥" : ">"} ₹${minRequiredCtc.toLocaleString()} (${policy.minCtcMultiplier}× current ₹${acceptedCtc.toLocaleString()})`;
        missingCriteria.push(label);
        constraints.push({
          type: "placement_policy_restriction",
          label,
          requiredValue: `${policy.allowSameCtcUpgrade ? "≥" : ">"} ₹${minRequiredCtc.toLocaleString()}`,
          currentValue: `₹${targetCtc.toLocaleString()} role`,
          difference: `₹${diff.toLocaleString()} below threshold`,
          explanation:
            "Campus upgrade policy only allows applying to equal or higher compensation roles after accepting an offer.",
          recommendedAction:
            "Target roles offering higher CTC than your current accepted package.",
          estimatedHours: 0,
          feasibleBeforeDeadline: false,
          isActionable: false,
        });
      } else {
        packageUpgradeDelta = targetCtc - acceptedCtc;
      }
    }
  }

  // Branch restriction
  if (
    jobData.allowedBranches.length > 0 &&
    !jobData.allowedBranches.includes(studentProfile.branchId)
  ) {
    missingCriteria.push("Branch not eligible");
    constraints.push({
      type: "branch_restriction",
      label: "Branch not eligible",
      requiredValue: jobData.allowedBranchNames?.length
        ? jobData.allowedBranchNames.join(", ")
        : `${jobData.allowedBranches.length} specified branch(es)`,
      currentValue: `Branch ID #${studentProfile.branchId}`,
      difference: "Branch mismatch",
      explanation:
        "This company has restricted applications to specific academic departments.",
      recommendedAction:
        "Focus on roles open to your branch — branch eligibility cannot be changed for this drive.",
      estimatedHours: 0,
      feasibleBeforeDeadline: false,
      isActionable: false,
    });
  }

  // Academic restrictions vs missing profile info
  if (r?.minCgpa) {
    const req = Number(r.minCgpa);
    if (studentProfile.cgpa === null || studentProfile.cgpa === "") {
      const label = `Requires ${r.minCgpa} CGPA`;
      missingCriteria.push(label);
      constraints.push({
        type: "missing_information",
        label: "CGPA not recorded",
        requiredValue: `≥ ${req.toFixed(2)}`,
        currentValue: "Missing",
        difference: "Unverified",
        explanation:
          "Your CGPA is not entered in your profile, so eligibility cannot be verified.",
        recommendedAction: "Add your verified CGPA in My Profile.",
        estimatedHours: 0.25,
        feasibleBeforeDeadline: !isExpired,
        isActionable: true,
      });
    } else if (Number(studentProfile.cgpa) < req) {
      const cur = Number(studentProfile.cgpa);
      const label = `Requires ${r.minCgpa} CGPA`;
      missingCriteria.push(label);
      constraints.push({
        type: "academic_restriction",
        label,
        requiredValue: `≥ ${req.toFixed(2)} CGPA`,
        currentValue: `${cur.toFixed(2)} CGPA`,
        difference: `${(req - cur).toFixed(2)} below cutoff`,
        explanation:
          "Academic CGPA cutoffs cannot normally be improved before a drive's application deadline.",
        recommendedAction:
          "Do not invest time solely to unlock this role — focus on roles matching your current CGPA.",
        estimatedHours: 0,
        feasibleBeforeDeadline: false,
        isActionable: false,
      });
    }
  }

  if (r?.minTenthPct) {
    const req = Number(r.minTenthPct);
    if (studentProfile.tenthPct === null || studentProfile.tenthPct === "") {
      const label = `Requires ${r.minTenthPct}% in 10th`;
      missingCriteria.push(label);
      constraints.push({
        type: "missing_information",
        label: "10th percentage not recorded",
        requiredValue: `≥ ${req}%`,
        currentValue: "Missing",
        difference: "Unverified",
        explanation:
          "Your 10th-grade percentage is missing from your academic profile.",
        recommendedAction: "Update your 10th marks in My Profile.",
        estimatedHours: 0.25,
        feasibleBeforeDeadline: !isExpired,
        isActionable: true,
      });
    } else if (Number(studentProfile.tenthPct) < req) {
      const cur = Number(studentProfile.tenthPct);
      const label = `Requires ${r.minTenthPct}% in 10th`;
      missingCriteria.push(label);
      constraints.push({
        type: "academic_restriction",
        label,
        requiredValue: `≥ ${req}%`,
        currentValue: `${cur}%`,
        difference: `${(req - cur).toFixed(1)}% below cutoff`,
        explanation:
          "Historical 10th-grade marks are fixed and cannot be changed.",
        recommendedAction:
          "Skip this listing and prioritize roles without this cutoff.",
        estimatedHours: 0,
        feasibleBeforeDeadline: false,
        isActionable: false,
      });
    }
  }

  if (r?.minTwelfthPct) {
    const req = Number(r.minTwelfthPct);
    if (studentProfile.twelfthPct === null || studentProfile.twelfthPct === "") {
      const label = `Requires ${r.minTwelfthPct}% in 12th`;
      missingCriteria.push(label);
      constraints.push({
        type: "missing_information",
        label: "12th percentage not recorded",
        requiredValue: `≥ ${req}%`,
        currentValue: "Missing",
        difference: "Unverified",
        explanation:
          "Your 12th-grade percentage is missing from your academic profile.",
        recommendedAction: "Update your 12th marks in My Profile.",
        estimatedHours: 0.25,
        feasibleBeforeDeadline: !isExpired,
        isActionable: true,
      });
    } else if (Number(studentProfile.twelfthPct) < req) {
      const cur = Number(studentProfile.twelfthPct);
      const label = `Requires ${r.minTwelfthPct}% in 12th`;
      missingCriteria.push(label);
      constraints.push({
        type: "academic_restriction",
        label,
        requiredValue: `≥ ${req}%`,
        currentValue: `${cur}%`,
        difference: `${(req - cur).toFixed(1)}% below cutoff`,
        explanation:
          "Historical 12th-grade marks are fixed and cannot be changed.",
        recommendedAction:
          "Skip this listing and prioritize roles matching your marks.",
        estimatedHours: 0,
        feasibleBeforeDeadline: false,
        isActionable: false,
      });
    }
  }

  if (
    r?.maxBacklogs !== null &&
    r?.maxBacklogs !== undefined &&
    studentProfile.backlogs > r.maxBacklogs
  ) {
    const label = `Max ${r.maxBacklogs} backlogs allowed`;
    missingCriteria.push(label);
    constraints.push({
      type: "academic_restriction",
      label,
      requiredValue: `≤ ${r.maxBacklogs} active`,
      currentValue: `${studentProfile.backlogs} active`,
      difference: `${studentProfile.backlogs - r.maxBacklogs} over limit`,
      explanation:
        "Active backlogs can only be cleared during official university examinations.",
      recommendedAction:
        "Clear pending backlogs before future placement cycles or target roles that allow backlogs.",
      estimatedHours: 0,
      feasibleBeforeDeadline: false,
      isActionable: false,
    });
  }

  const skillMap = new Map(
    studentSkills.map((s) => [s.skillId, s.proficiency]),
  );

  // Check if any non-resolvable hard restriction blocks this job
  const hasHardBlocker = constraints.some(
    (c) =>
      c.type === "academic_restriction" ||
      c.type === "branch_restriction" ||
      c.type === "placement_policy_restriction" ||
      c.type === "deadline_restriction",
  );

  const skillGaps: SkillGap[] = [];
  const minimalImprovementSet: MinimalImprovementItem[] = [];
  const addedSkillIds = new Set<number>();
  let matchedSkillsCount = 0;

  // Helper to record prerequisite gaps for a missing mandatory skill
  const prereqEdges = jobData.prerequisites ?? [];
  function collectPrerequisites(
    targetSkillId: number,
    targetSkillName: string,
    visited = new Set<number>(),
  ) {
    if (visited.has(targetSkillId)) return;
    visited.add(targetSkillId);
    for (const edge of prereqEdges) {
      if (edge.skillId !== targetSkillId) continue;
      const curPrereq = skillMap.get(edge.prerequisiteSkillId) ?? 0;
      if (curPrereq < edge.minRequiredLevel) {
        collectPrerequisites(
          edge.prerequisiteSkillId,
          edge.prerequisiteSkillName,
          visited,
        );
        const est = estimateSkillLearningHours(
          edge.prerequisiteSkillId,
          curPrereq,
          edge.minRequiredLevel,
          jobData.learningCosts,
        );
        const feasible =
          !hasHardBlocker &&
          (availableHoursBeforeDeadline === null ||
            est <= availableHoursBeforeDeadline);
        if (!addedSkillIds.has(edge.prerequisiteSkillId)) {
          addedSkillIds.add(edge.prerequisiteSkillId);
          constraints.push({
            type: "prerequisite_restriction",
            label: `Prerequisite: ${edge.prerequisiteSkillName} (Lvl ${edge.minRequiredLevel}) before ${targetSkillName}`,
            requiredValue: `Level ${edge.minRequiredLevel}/5`,
            currentValue: `Level ${curPrereq}/5`,
            difference: `+${edge.minRequiredLevel - curPrereq} level(s)`,
            explanation: `${targetSkillName} depends on foundational ${edge.prerequisiteSkillName} knowledge.`,
            recommendedAction: hasHardBlocker
              ? `Not prioritized because a non-resolvable restriction already blocks this job.`
              : `Complete ${edge.prerequisiteSkillName} to Level ${edge.minRequiredLevel}/5 first (~${est}h).`,
            estimatedHours: est,
            feasibleBeforeDeadline: feasible,
            isActionable: !hasHardBlocker,
            skillId: edge.prerequisiteSkillId,
            skillName: edge.prerequisiteSkillName,
            targetProficiency: edge.minRequiredLevel,
            currentProficiency: curPrereq,
            prerequisiteOf: targetSkillName,
          });
          if (!hasHardBlocker) {
            minimalImprovementSet.push({
              skillId: edge.prerequisiteSkillId,
              skillName: edge.prerequisiteSkillName,
              fromLevel: curPrereq,
              toLevel: edge.minRequiredLevel,
              estimatedHours: est,
              isPrerequisite: true,
            });
          }
        }
      }
    }
  }

  for (const req of jobData.requiredSkills) {
    const current = skillMap.get(req.skillId) ?? 0;
    if (current < req.minimumProficiency) {
      const est = estimateSkillLearningHours(
        req.skillId,
        current,
        req.minimumProficiency,
        jobData.learningCosts,
      );
      skillGaps.push({
        skillId: req.skillId,
        skillName: req.skillName,
        isMandatory: req.isMandatory,
        requiredProficiency: req.minimumProficiency,
        currentProficiency: current,
        estimatedHours: est,
      });
      if (req.isMandatory) {
        missingCriteria.push(
          `Mandatory skill: ${req.skillName} (Lvl ${req.minimumProficiency})`,
        );
        collectPrerequisites(req.skillId, req.skillName);
        const feasible =
          !hasHardBlocker &&
          (availableHoursBeforeDeadline === null ||
            est <= availableHoursBeforeDeadline);
        constraints.push({
          type: "actionable_skill_gap",
          label: `Mandatory skill: ${req.skillName} (Lvl ${req.minimumProficiency})`,
          requiredValue: `Level ${req.minimumProficiency}/5`,
          currentValue: `Level ${current}/5`,
          difference: `+${req.minimumProficiency - current} level(s)`,
          explanation: hasHardBlocker
            ? `Even after learning ${req.skillName}, another hard restriction keeps this role ineligible.`
            : `${req.skillName} is required at Level ${req.minimumProficiency}/5 and can be learned via study and verified assessment.`,
          recommendedAction: hasHardBlocker
            ? `Skip for this job — focus on roles where you pass academic and policy cutoffs.`
            : `Study ${req.skillName} (~${est}h) and verify proficiency through an assessment.`,
          estimatedHours: est,
          feasibleBeforeDeadline: feasible,
          isActionable: !hasHardBlocker,
          skillId: req.skillId,
          skillName: req.skillName,
          targetProficiency: req.minimumProficiency,
          currentProficiency: current,
        });
        if (!hasHardBlocker && !addedSkillIds.has(req.skillId)) {
          addedSkillIds.add(req.skillId);
          minimalImprovementSet.push({
            skillId: req.skillId,
            skillName: req.skillName,
            fromLevel: current,
            toLevel: req.minimumProficiency,
            estimatedHours: est,
            isPrerequisite: false,
          });
        }
      }
    } else {
      matchedSkillsCount++;
    }
  }

  const actionableConstraints = constraints.filter((c) => c.isActionable);
  const nonResolvableConstraints = constraints.filter((c) => !c.isActionable);
  const estimatedResolutionHours = hasHardBlocker
    ? 0
    : minimalImprovementSet.reduce((sum, item) => sum + item.estimatedHours, 0);
  const deadlineFeasible =
    !hasHardBlocker &&
    (availableHoursBeforeDeadline === null ||
      estimatedResolutionHours <= availableHoursBeforeDeadline);

  const meetsDeterministicRules = alreadyHired ? true : missingCriteria.length === 0;

  // Evaluate whether failures are ONLY minor 10th/12th percentage shortfalls
  const schoolMarkConstraints = constraints.filter(
    (c) =>
      c.type === "academic_restriction" &&
      (c.label.includes("in 10th") || c.label.includes("in 12th")),
  );
  const otherFailures = constraints.filter(
    (c) =>
      !(
        c.type === "academic_restriction" &&
        (c.label.includes("in 10th") || c.label.includes("in 12th"))
      ),
  );
  const onlyMinorSchoolMarkFailure =
    !alreadyHired &&
    schoolMarkConstraints.length > 0 &&
    otherFailures.length === 0;

  let schoolCutoffDeficitPct = 0;
  if (r?.minTenthPct && studentProfile.tenthPct) {
    schoolCutoffDeficitPct = Math.max(
      schoolCutoffDeficitPct,
      Number(r.minTenthPct) - Number(studentProfile.tenthPct),
    );
  }
  if (r?.minTwelfthPct && studentProfile.twelfthPct) {
    schoolCutoffDeficitPct = Math.max(
      schoolCutoffDeficitPct,
      Number(r.minTwelfthPct) - Number(studentProfile.twelfthPct),
    );
  }

  const mandatorySkills = jobData.requiredSkills.filter((s) => s.isMandatory);
  const preferredSkills = jobData.requiredSkills.filter((s) => !s.isMandatory);
  const mandatorySkillPct =
    mandatorySkills.length > 0
      ? mandatorySkills.filter(
          (s) => (skillMap.get(s.skillId) ?? 0) >= s.minimumProficiency,
        ).length / mandatorySkills.length
      : 1;
  const preferredSkillPct =
    preferredSkills.length > 0
      ? preferredSkills.filter(
          (s) => (skillMap.get(s.skillId) ?? 0) >= s.minimumProficiency,
        ).length / preferredSkills.length
      : 0.5;

  const projectCount = studentProfile.projectCount ?? 0;
  const relevantProjectSkillsPct =
    studentProfile.relevantProjectSkillsPct ??
    (projectCount > 0 ? Math.min(1, mandatorySkillPct * 0.85) : 0);

  const fairChance = evaluateFairChanceModel({
    cgpa: studentProfile.cgpa ? Number(studentProfile.cgpa) : null,
    tenthPct: studentProfile.tenthPct ? Number(studentProfile.tenthPct) : null,
    twelfthPct: studentProfile.twelfthPct
      ? Number(studentProfile.twelfthPct)
      : null,
    backlogs: studentProfile.backlogs,
    projectCount,
    relevantProjectSkillsPct,
    mandatorySkillPct,
    preferredSkillPct,
    schoolCutoffDeficitPct,
    meetsDeterministicRules,
    onlyMinorSchoolMarkFailure,
  });

  const isEligible =
    alreadyHired || meetsDeterministicRules || fairChance.fairChanceExceptionGranted;

  return {
    isEligible,
    alreadyHired,
    meetsDeterministicRules,
    fairChance,
    missingCriteria: alreadyHired ? [] : missingCriteria,
    skillGaps,
    matchedSkillsCount,
    packageUpgradeDelta,
    constraints: alreadyHired ? [] : constraints,
    actionableConstraints: alreadyHired ? [] : actionableConstraints,
    nonResolvableConstraints: alreadyHired ? [] : nonResolvableConstraints,
    hasHardBlocker: alreadyHired ? false : hasHardBlocker,
    minimalImprovementSet: alreadyHired ? [] : minimalImprovementSet,
    estimatedResolutionHours,
    availableHoursBeforeDeadline,
    deadlineFeasible,
  };
}
