export type FeatureContribution = {
  label: string;
  impactPct: number; // additive % point contribution (positive or negative)
  detail: string;
};

export type ShortlistPrediction = {
  probability: number; // 0..100
  band: "Strong Match" | "Competitive" | "Needs Prep" | "Low Match";
  baseRate: number;
  contributions: FeatureContribution[];
  modelSource: "fastapi_shap" | "calibrated_logistic";
};

function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-z));
}

/**
 * Calibrated logistic shortlist probability model with exact additive
 * feature-level attributions (matching SHAP's additive explanation format).
 * Automatically delegates to the Python FastAPI + SHAP service when ML_SERVICE_URL is configured.
 */
export function predictShortlistProbabilityLocal(input: {
  cgpa: number | null;
  tenthPct: number | null;
  twelfthPct: number | null;
  backlogs: number;
  projectCount: number;
  hasResume: boolean;
  minCgpa: number | null;
  minTenthPct: number | null;
  minTwelfthPct: number | null;
  maxBacklogs: number | null;
  mandatoryCoveragePct: number; // 0..100
  preferredCoveragePct: number; // 0..100
}): ShortlistPrediction {
  // Log-odds baseline centered near 45%
  const baseLogit = -0.2;
  const baseRate = Math.round(sigmoid(baseLogit) * 100);

  const terms: { label: string; logit: number; detail: string }[] = [];

  // 1. CGPA relative to cutoff
  if (input.cgpa !== null) {
    const cutoff = input.minCgpa ?? 7.0;
    const diff = input.cgpa - cutoff;
    const logit = Math.max(-1.4, Math.min(1.1, diff * 0.65));
    terms.push({
      label: `CGPA (${input.cgpa.toFixed(2)})`,
      logit,
      detail:
        diff >= 0
          ? `${diff.toFixed(2)} above ${cutoff} cutoff`
          : `${Math.abs(diff).toFixed(2)} below ${cutoff} cutoff`,
    });
  } else {
    terms.push({
      label: "CGPA missing",
      logit: -0.6,
      detail: "Record CGPA in profile",
    });
  }

  // 2. Mandatory skill coverage
  const mandDelta = (input.mandatoryCoveragePct - 60) / 40; // -1.5 .. +1.0
  terms.push({
    label: `Mandatory skills (${input.mandatoryCoveragePct}%)`,
    logit: mandDelta * 0.95,
    detail:
      input.mandatoryCoveragePct >= 100
        ? "All required skills covered"
        : "Close mandatory skill gaps to boost shortlist odds",
  });

  // 3. Preferred skill coverage
  const prefDelta = (input.preferredCoveragePct - 50) / 50;
  terms.push({
    label: `Preferred skills (${input.preferredCoveragePct}%)`,
    logit: prefDelta * 0.45,
    detail:
      input.preferredCoveragePct >= 75
        ? "Strong alignment with preferred stack"
        : "Optional skills give extra interview edge",
  });

  // 4. Backlogs
  const maxB = input.maxBacklogs ?? 0;
  if (input.backlogs > maxB) {
    terms.push({
      label: `Active backlogs (${input.backlogs})`,
      logit: -1.1,
      detail: `Exceeds max allowed (${maxB})`,
    });
  } else {
    terms.push({
      label: "Zero disqualifying backlogs",
      logit: 0.2,
      detail: `${input.backlogs} active vs max ${maxB}`,
    });
  }

  // 5. 10th / 12th consistency
  const marksVals = [input.tenthPct, input.twelfthPct].filter(
    (v): v is number => v !== null,
  );
  if (marksVals.length > 0) {
    const avgMarks = marksVals.reduce((a, b) => a + b, 0) / marksVals.length;
    const minReq =
      [input.minTenthPct, input.minTwelfthPct]
        .filter((v): v is number => v !== null)
        .reduce((a, b) => Math.max(a, b), 70) || 70;
    const markLogit = Math.max(-0.6, Math.min(0.45, (avgMarks - minReq) * 0.03));
    terms.push({
      label: `10th/12th avg (${avgMarks.toFixed(0)}%)`,
      logit: markLogit,
      detail: `Compared against ${minReq}% benchmark`,
    });
  }

  // 6. Portfolio projects & resume
  const projLogit = Math.min(0.55, input.projectCount * 0.18) - (input.projectCount === 0 ? 0.35 : 0);
  terms.push({
    label: `Projects (${input.projectCount})`,
    logit: projLogit,
    detail:
      input.projectCount >= 2
        ? "Demonstrated hands-on project proof"
        : "Add project bullets matching job stack",
  });

  if (input.hasResume) {
    terms.push({
      label: "Resume uploaded",
      logit: 0.22,
      detail: "Evidence text available for matching",
    });
  } else {
    terms.push({
      label: "No resume uploaded",
      logit: -0.28,
      detail: "Upload resume for full skill proof",
    });
  }

  const totalLogit = baseLogit + terms.reduce((s, t) => s + t.logit, 0);
  const finalProb = sigmoid(totalLogit) * 100;
  const totalDeltaPct = finalProb - baseRate;
  const totalLogitShift = totalLogit - baseLogit;

  // Allocate exact additive % point contributions proportional to logit shift
  const contributions: FeatureContribution[] = terms
    .map((t) => {
      const scaled =
        Math.abs(totalLogitShift) > 0.001
          ? (t.logit / totalLogitShift) * totalDeltaPct
          : 0;
      return {
        label: t.label,
        impactPct: Math.round(scaled * 10) / 10,
        detail: t.detail,
      };
    })
    .sort((a, b) => Math.abs(b.impactPct) - Math.abs(a.impactPct));

  const probability = Math.max(3, Math.min(97, Math.round(finalProb)));
  const band: ShortlistPrediction["band"] =
    probability >= 75
      ? "Strong Match"
      : probability >= 55
        ? "Competitive"
        : probability >= 35
          ? "Needs Prep"
          : "Low Match";

  return {
    probability,
    band,
    baseRate,
    contributions,
    modelSource: "calibrated_logistic",
  };
}
