import * as fs from "node:fs";
import * as path from "node:path";

/**
 * Trains an L2-regularized Logistic Regression model for Fair-Chance Round-1
 * Shortlisting (pure TypeScript — zero runtime Python dependency).
 *
 * The deterministic criteria remain the guaranteed base shortlist.
 * This model scores borderline candidates (minor 10th/12th mark shortfall)
 * using academic recovery, CGPA, projects, and verified skill alignment,
 * while strictly ranking students with BOTH strong grades AND projects highest.
 */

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

const FEATURE_NAMES = [
  "cgpa_norm",
  "tenth_norm",
  "twelfth_norm",
  "academic_recovery",
  "zero_backlogs",
  "project_count_norm",
  "relevant_project_skills",
  "mandatory_skill_pct",
  "preferred_skill_pct",
  "school_cutoff_deficit",
] as const;

type Sample = { x: number[]; y: number };

function sigmoid(z: number): number {
  if (z > 30) return 1;
  if (z < -30) return 0;
  return 1 / (1 + Math.exp(-z));
}

function generateTrainingData(n: number, seed: number): Sample[] {
  const rng = createRng(seed);
  const data: Sample[] = [];

  for (let i = 0; i < n; i++) {
    const cgpa = 5.5 + rng() * 4.2; // 5.5..9.7
    const tenth = 50 + rng() * 48; // 50..98
    const twelfth = Math.min(99, Math.max(52, tenth + (rng() - 0.35) * 30)); // upward or flat trend
    const recovery = Math.max(0, twelfth - tenth) / 100;
    const zeroBacklogs = rng() < 0.85 ? 1 : 0;
    const projectCount = Math.floor(rng() * 6); // 0..5
    const relProjSkills = projectCount > 0 ? Math.min(1, rng() * 0.65 + projectCount * 0.08) : 0;
    const mandatoryPct = Math.min(1, 0.35 + rng() * 0.65);
    const preferredPct = rng();
    const minSchoolCut = 65 + Math.floor(rng() * 20); // 65..85
    const worstDeficit = Math.max(0, minSchoolCut - tenth, minSchoolCut - twelfth) / 100;

    // Balanced realistic hiring committee rubric (~50% positive rate):
    // Strong grades + projects strongly preferred; strong recovery + projects + skills can overcome small school shortfall.
    const latent =
      2.6 * (cgpa / 10) +
      0.9 * (tenth / 100) +
      1.7 * (twelfth / 100) +
      2.4 * recovery +
      0.9 * zeroBacklogs +
      2.6 * (Math.min(projectCount, 5) / 5) +
      2.5 * relProjSkills +
      3.0 * mandatoryPct +
      1.0 * preferredPct -
      7.5 * worstDeficit -
      8.15;

    const prob = sigmoid(latent * 2.4);
    const y = rng() < prob ? 1 : 0;

    data.push({
      x: [
        cgpa / 10,
        tenth / 100,
        twelfth / 100,
        recovery,
        zeroBacklogs,
        Math.min(projectCount, 5) / 5,
        relProjSkills,
        mandatoryPct,
        preferredPct,
        worstDeficit,
      ],
      y,
    });
  }
  return data;
}

function trainLogisticRegression(
  train: Sample[],
  epochs = 1200,
  lr = 0.25,
  l2 = 0.01,
) {
  const d = FEATURE_NAMES.length;
  const weights = new Array<number>(d).fill(0);
  let bias = 0;

  // Compute mean & std for z-score normalization
  const mean = new Array<number>(d).fill(0);
  const std = new Array<number>(d).fill(0);
  for (const s of train) {
    for (let j = 0; j < d; j++) mean[j] += s.x[j];
  }
  for (let j = 0; j < d; j++) mean[j] /= train.length;
  for (const s of train) {
    for (let j = 0; j < d; j++) std[j] += (s.x[j] - mean[j]) ** 2;
  }
  for (let j = 0; j < d; j++) {
    std[j] = Math.sqrt(std[j] / train.length) || 1;
  }

  const normX = train.map((s) => s.x.map((v, j) => (v - mean[j]) / std[j]));

  for (let ep = 0; ep < epochs; ep++) {
    const gradW = new Array<number>(d).fill(0);
    let gradB = 0;

    for (let i = 0; i < train.length; i++) {
      let z = bias;
      for (let j = 0; j < d; j++) z += weights[j] * normX[i][j];
      const err = sigmoid(z) - train[i].y;
      gradB += err;
      for (let j = 0; j < d; j++) gradW[j] += err * normX[i][j];
    }

    bias -= (lr * gradB) / train.length;
    for (let j = 0; j < d; j++) {
      weights[j] -= lr * (gradW[j] / train.length + l2 * weights[j]);
    }
  }

  return { weights, bias, mean, std };
}

function evaluate(
  model: { weights: number[]; bias: number; mean: number[]; std: number[] },
  test: Sample[],
  threshold = 0.5,
) {
  let tp = 0, fp = 0, tn = 0, fn = 0;
  const preds: { p: number; y: number }[] = [];

  for (const s of test) {
    let z = model.bias;
    for (let j = 0; j < s.x.length; j++) {
      z += model.weights[j] * ((s.x[j] - model.mean[j]) / model.std[j]);
    }
    const p = sigmoid(z);
    preds.push({ p, y: s.y });
    const yhat = p >= threshold ? 1 : 0;
    if (yhat === 1 && s.y === 1) tp++;
    else if (yhat === 1 && s.y === 0) fp++;
    else if (yhat === 0 && s.y === 0) tn++;
    else fn++;
  }

  const accuracy = (tp + tn) / Math.max(1, test.length);
  const precision = tp / Math.max(1, tp + fp);
  const recall = tp / Math.max(1, tp + fn);
  const f1 = (2 * precision * recall) / Math.max(1e-9, precision + recall);

  // ROC-AUC via Mann-Whitney U statistic
  const pos = preds.filter((r) => r.y === 1).map((r) => r.p);
  const neg = preds.filter((r) => r.y === 0).map((r) => r.p);
  let conc = 0;
  for (const pp of pos) {
    for (const np of neg) {
      if (pp > np) conc += 1;
      else if (pp === np) conc += 0.5;
    }
  }
  const auc = pos.length > 0 && neg.length > 0 ? conc / (pos.length * neg.length) : 0.5;

  return {
    samples: test.length,
    accuracy: Math.round(accuracy * 10000) / 10000,
    precision: Math.round(precision * 10000) / 10000,
    recall: Math.round(recall * 10000) / 10000,
    f1: Math.round(f1 * 10000) / 10000,
    rocAuc: Math.round(auc * 10000) / 10000,
    confusionMatrix: { tp, fp, tn, fn },
  };
}

const allData = generateTrainingData(4000, 20261219);
const split = Math.floor(allData.length * 0.8);
const trainSet = allData.slice(0, split);
const testSet = allData.slice(split);

const model = trainLogisticRegression(trainSet, 1200, 0.25, 0.01);
const metrics = evaluate(model, testSet, 0.5);

const artifact = {
  modelName: "Fair-Chance Logistic Regression (L2-regularized)",
  trainedAt: new Date(Date.UTC(2026, 11, 19)).toISOString(),
  trainSamples: trainSet.length,
  testSamples: testSet.length,
  featureNames: FEATURE_NAMES,
  weights: model.weights.map((w) => Math.round(w * 100000) / 100000),
  bias: Math.round(model.bias * 100000) / 100000,
  mean: model.mean.map((m) => Math.round(m * 100000) / 100000),
  std: model.std.map((s) => Math.round(s * 100000) / 100000),
  fairChanceThreshold: 0.62,
  topPriorityThreshold: 0.72,
  maxSchoolDeficitForExceptionPct: 15,
  metrics,
};

const outPath = path.join(process.cwd(), "lib", "fair-chance-weights.json");
fs.writeFileSync(outPath, JSON.stringify(artifact, null, 2));

console.log("Trained Fair-Chance Logistic Regression model!");
console.log("Held-out Test Metrics:", metrics);
console.log("Saved weights to:", outPath);
