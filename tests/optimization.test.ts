import test from "node:test";
import assert from "node:assert/strict";

import { evaluateJobEligibility } from "../lib/eligibility";
import { optimizeStudentLearningRoadmap } from "../lib/learning-optimizer";
import { optimizeWorkshopsConstraintBased } from "../lib/cohort-optimizer";

const NOW = Date.UTC(2026, 11, 19);
const futureDeadline = (days: number) => new Date(NOW + days * 86_400_000);

test("Module 1: CGPA hard blocker suppresses skill learning recommendations", () => {
  const res = evaluateJobEligibility(
    { branchId: 1, cgpa: "6.5", tenthPct: "85", twelfthPct: "82", backlogs: 0 },
    [],
    {
      deadline: futureDeadline(30),
      allowedBranches: [1],
      rules: { minCgpa: "8.0", minTenthPct: "70", minTwelfthPct: "70", maxBacklogs: 0 },
      requiredSkills: [{ skillId: 1, skillName: "Python", isMandatory: true, minimumProficiency: 3 }],
    },
  );

  assert.equal(res.isEligible, false);
  assert.equal(res.hasHardBlocker, true);
  assert.equal(res.minimalImprovementSet.length, 0);
  assert.ok(res.nonResolvableConstraints.some((c) => c.type === "academic_restriction"));
});

test("Module 1: Already-hired student is not falsely marked ineligible by policy", () => {
  const res = evaluateJobEligibility(
    {
      branchId: 1,
      cgpa: "9.0",
      tenthPct: "95",
      twelfthPct: "92",
      backlogs: 0,
      acceptedPackageCtc: 1_200_000,
      acceptedOfferCount: 1,
      existingApplicationStatus: "hired",
      policy: { minCtcMultiplier: 1.5, maxAcceptedOffers: 1, allowSameCtcUpgrade: false },
    },
    [{ skillId: 1, proficiency: 4 }],
    {
      ctc: "1200000",
      deadline: futureDeadline(20),
      allowedBranches: [1],
      rules: { minCgpa: "7.0", minTenthPct: "70", minTwelfthPct: "70", maxBacklogs: 0 },
      requiredSkills: [{ skillId: 1, skillName: "SQL", isMandatory: true, minimumProficiency: 3 }],
    },
  );

  assert.equal(res.isEligible, true);
  assert.equal(res.alreadyHired, true);
  assert.equal(res.constraints.length, 0);
});

test("Module 2: Complementary skill synergy (SQL + Python unlocks 4 jobs)", () => {
  const SQL = 1;
  const PYTHON = 2;
  const costs = new Map([
    [`${SQL}`, 4], // 0 -> 2 = 8h
    [`${PYTHON}`, 4], // 0 -> 2 = 8h
  ]);

  const jobs = [
    {
      id: 1,
      title: "SQL Role",
      companyName: "A",
      ctc: "800000",
      deadline: futureDeadline(30),
      allowedBranches: [1],
      rules: null,
      requiredSkills: [{ skillId: SQL, skillName: "SQL", isMandatory: true, minimumProficiency: 2 }],
    },
    {
      id: 2,
      title: "Python Role",
      companyName: "B",
      ctc: "900000",
      deadline: futureDeadline(30),
      allowedBranches: [1],
      rules: null,
      requiredSkills: [{ skillId: PYTHON, skillName: "Python", isMandatory: true, minimumProficiency: 2 }],
    },
    {
      id: 3,
      title: "Data Role 1",
      companyName: "C",
      ctc: "1200000",
      deadline: futureDeadline(30),
      allowedBranches: [1],
      rules: null,
      requiredSkills: [
        { skillId: SQL, skillName: "SQL", isMandatory: true, minimumProficiency: 2 },
        { skillId: PYTHON, skillName: "Python", isMandatory: true, minimumProficiency: 2 },
      ],
    },
    {
      id: 4,
      title: "Data Role 2",
      companyName: "D",
      ctc: "1400000",
      deadline: futureDeadline(30),
      allowedBranches: [1],
      rules: null,
      requiredSkills: [
        { skillId: SQL, skillName: "SQL", isMandatory: true, minimumProficiency: 2 },
        { skillId: PYTHON, skillName: "Python", isMandatory: true, minimumProficiency: 2 },
      ],
    },
  ];

  const res = optimizeStudentLearningRoadmap(
    { branchId: 1, cgpa: "8.5", tenthPct: "90", twelfthPct: "88", backlogs: 0 },
    [],
    jobs,
    {
      learningBudgetHours: 20,
      dailyLearningHours: 2,
      mode: "job_count",
      learningCosts: costs,
      nowMs: NOW,
    },
  );

  assert.equal(res.currentEligibleCount, 0);
  assert.equal(res.additionalOpportunities, 4);
  assert.equal(res.totalEstimatedHours, 16);
  assert.equal(res.algorithmUsed, "exact_branch_and_bound");
});

test("Module 2: Prerequisite ordering schedules Docker before Kubernetes", () => {
  const DOCKER = 7;
  const K8S = 8;
  const res = optimizeStudentLearningRoadmap(
    { branchId: 1, cgpa: "8.0", tenthPct: "80", twelfthPct: "80", backlogs: 0 },
    [],
    [
      {
        id: 10,
        title: "Cloud Engineer",
        companyName: "Adobe",
        ctc: "2100000",
        deadline: futureDeadline(30),
        allowedBranches: [1],
        rules: null,
        requiredSkills: [{ skillId: K8S, skillName: "Kubernetes", isMandatory: true, minimumProficiency: 2 }],
      },
    ],
    {
      learningBudgetHours: 30,
      dailyLearningHours: 2,
      mode: "job_count",
      prerequisites: [
        {
          skillId: K8S,
          skillName: "Kubernetes",
          prerequisiteSkillId: DOCKER,
          prerequisiteSkillName: "Docker",
          minRequiredLevel: 2,
        },
      ],
      learningCosts: new Map([
        [`${DOCKER}`, 3],
        [`${K8S}`, 4],
      ]),
      nowMs: NOW,
    },
  );

  assert.equal(res.additionalOpportunities, 1);
  assert.equal(res.recommendedSequence.length, 2);
  assert.equal(res.recommendedSequence[0].skillId, DOCKER);
  assert.equal(res.recommendedSequence[1].skillId, K8S);
});

test("Module 3: Workshop optimizer enforces seat capacity and tracks zero-to-positive recovery", () => {
  const students = [
    { studentId: 1, name: "A", branchId: 1, branchName: "CSE", cgpa: 8.5, tenthPct: 85, twelfthPct: 85, backlogs: 0, skillProficiencies: {} },
    { studentId: 2, name: "B", branchId: 1, branchName: "CSE", cgpa: 8.2, tenthPct: 80, twelfthPct: 80, backlogs: 0, skillProficiencies: {} },
    { studentId: 3, name: "C", branchId: 2, branchName: "IT", cgpa: 7.9, tenthPct: 80, twelfthPct: 80, backlogs: 0, skillProficiencies: {} },
  ];
  const jobs = [
    {
      jobId: 1,
      title: "Data Engineer",
      companyName: "X",
      allowedBranchIds: [1, 2],
      minCgpa: 7.0,
      skills: [
        { skillName: "SQL", isMandatory: true, minProficiency: 3 },
        { skillName: "Python", isMandatory: true, minProficiency: 3 },
      ],
    },
  ];

  const res = optimizeWorkshopsConstraintBased(students, jobs, {
    maxWorkshops: 2,
    trainingBudgetInr: 20000,
    maxTotalHours: 12,
    seatCapacityPerWorkshop: 2,
    prioritizeZeroEligible: true,
  });

  assert.equal(res.beforeZeroEligibleStudents, 3);
  assert.equal(res.zeroToPositiveRecovered, 2); // capped at seat capacity = 2
  assert.ok(res.selectedWorkshops.every((w) => w.enrolledStudentIds.length <= 2));
});

test("Fair-Chance ML: Low 10th marks offset by strong 12th, CGPA, skills & projects", () => {
  const topStudent = evaluateJobEligibility(
    {
      branchId: 1,
      cgpa: "9.1",
      tenthPct: "94",
      twelfthPct: "93",
      backlogs: 0,
      projectCount: 4,
      relevantProjectSkillsPct: 1.0,
    },
    [{ skillId: 1, proficiency: 4 }],
    {
      deadline: futureDeadline(25),
      allowedBranches: [1],
      rules: { minCgpa: "7.5", minTenthPct: "75", minTwelfthPct: "75", maxBacklogs: 0 },
      requiredSkills: [{ skillId: 1, skillName: "SQL", isMandatory: true, minimumProficiency: 3 }],
    },
  );

  const deterministicOnly = evaluateJobEligibility(
    {
      branchId: 1,
      cgpa: "7.8",
      tenthPct: "78",
      twelfthPct: "78",
      backlogs: 0,
      projectCount: 0,
      relevantProjectSkillsPct: 0,
    },
    [{ skillId: 1, proficiency: 3 }],
    {
      deadline: futureDeadline(25),
      allowedBranches: [1],
      rules: { minCgpa: "7.5", minTenthPct: "75", minTwelfthPct: "75", maxBacklogs: 0 },
      requiredSkills: [{ skillId: 1, skillName: "SQL", isMandatory: true, minimumProficiency: 3 }],
    },
  );

  const fairChanceStudent = evaluateJobEligibility(
    {
      branchId: 1,
      cgpa: "8.8",
      tenthPct: "68", // 7% below 75% cutoff
      twelfthPct: "91", // strong upward recovery
      backlogs: 0,
      projectCount: 4,
      relevantProjectSkillsPct: 1.0,
    },
    [{ skillId: 1, proficiency: 4 }],
    {
      deadline: futureDeadline(25),
      allowedBranches: [1],
      rules: { minCgpa: "7.5", minTenthPct: "75", minTwelfthPct: "75", maxBacklogs: 0 },
      requiredSkills: [{ skillId: 1, skillName: "SQL", isMandatory: true, minimumProficiency: 3 }],
    },
  );

  assert.equal(topStudent.fairChance.tier, "tier_1_top_priority");
  assert.equal(deterministicOnly.fairChance.tier, "tier_1_deterministic");
  assert.equal(fairChanceStudent.fairChance.tier, "tier_2_fair_chance");
  assert.equal(fairChanceStudent.isEligible, true);
  assert.equal(fairChanceStudent.meetsDeterministicRules, false);
  assert.ok(topStudent.fairChance.priorityRank < deterministicOnly.fairChance.priorityRank);
  assert.ok(deterministicOnly.fairChance.priorityRank < fairChanceStudent.fairChance.priorityRank);
});
