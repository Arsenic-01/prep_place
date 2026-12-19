import { KNOWN_SKILLS_BY_CATEGORY } from "@/lib/resume-parser";

export type ParsedJobDescription = {
  title?: string;
  ctc?: string; // Annual INR string
  minCgpa?: string;
  minTenthPct?: string;
  minTwelfthPct?: string;
  maxBacklogs?: string;
  branchIds: number[];
  skills: { name: string; isMandatory: boolean; minimumProficiency: number }[];
  rounds: { name: string; roundType: string; instructions: string }[];
};

const ALL_KNOWN_SKILLS = Object.values(KNOWN_SKILLS_BY_CATEGORY).flat();

const BRANCH_PATTERNS: { pattern: RegExp; keywords: string[] }[] = [
  { pattern: /\b(cse|cs|computer\s+science|computer\s+eng)/i, keywords: ["computer", "cse", "cs"] },
  { pattern: /\b(it|information\s+tech)/i, keywords: ["information", "it"] },
  { pattern: /\b(entc|ece|electronics|telecomm)/i, keywords: ["electronics", "entc", "ece"] },
  { pattern: /\b(mech|mechanical)/i, keywords: ["mechanical", "mech"] },
  { pattern: /\b(civil)/i, keywords: ["civil"] },
  { pattern: /\b(ai\s*&\s*ds|aids|data\s+science|artificial\s+intelligence)/i, keywords: ["data", "ai", "ds"] },
];

export function parseJobDescription(
  rawText: string,
  branches: { id: number; name: string }[],
  dbSkills: { id: number; name: string }[],
): ParsedJobDescription {
  const text = rawText.replace(/\r\n/g, "\n").trim();
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  // 1. Job Title (explicit "Role:" / "Position:" / "Title:" or first short line)
  let title: string | undefined;
  const titleMatch = text.match(
    /(?:job\s*title|role|position|designation)\s*[:\-–]\s*([^\n]{3,80})/i,
  );
  if (titleMatch) {
    title = titleMatch[1].trim();
  } else if (lines[0] && lines[0].length >= 4 && lines[0].length <= 65) {
    title = lines[0].replace(/^[-•*#]+\s*/, "").trim();
  }

  // 2. Annual CTC (handles "12 LPA", "12-16 LPA", "₹12,00,000", "CTC: 10.5 Lakhs")
  let ctc: string | undefined;
  const lpaMatch = text.match(
    /(?:ctc|package|salary|compensation|stipend)?[^0-9]{0,20}(\d{1,2}(?:\.\d{1,2})?)\s*(?:[-–to]+\s*\d{1,2}(?:\.\d{1,2})?\s*)?(?:lpa|lakhs?\s*(?:per\s*annum|p\.?a\.?)?)/i,
  );
  if (lpaMatch) {
    const val = Math.round(Number(lpaMatch[1]) * 100_000);
    if (Number.isFinite(val) && val > 0) ctc = String(val);
  } else {
    const inrMatch = text.match(
      /(?:₹|rs\.?|inr)\s*([\d,]{5,12})/i,
    );
    if (inrMatch) {
      const cleaned = inrMatch[1].replace(/,/g, "");
      if (Number(cleaned) > 0) ctc = cleaned;
    }
  }

  // 3. Min CGPA
  let minCgpa: string | undefined;
  const cgpaMatch = text.match(
    /(?:cgpa|cpi|gpa)[^0-9]{0,20}(\d(?:\.\d{1,2})?)/i,
  );
  if (cgpaMatch) {
    const n = Number(cgpaMatch[1]);
    if (n >= 0 && n <= 10) minCgpa = String(n);
  }

  // 4. 10th / 12th Percentages
  let minTenthPct: string | undefined;
  const tenthMatch = text.match(
    /(?:10th|ssc|class\s*10|tenth)[^0-9]{0,25}(\d{2}(?:\.\d{1,2})?)\s*%?/i,
  );
  if (tenthMatch && Number(tenthMatch[1]) <= 100) {
    minTenthPct = tenthMatch[1];
  }

  let minTwelfthPct: string | undefined;
  const twelfthMatch = text.match(
    /(?:12th|hsc|class\s*12|twelfth|diploma)[^0-9]{0,25}(\d{2}(?:\.\d{1,2})?)\s*%?/i,
  );
  if (twelfthMatch && Number(twelfthMatch[1]) <= 100) {
    minTwelfthPct = twelfthMatch[1];
  }

  // 5. Max Backlogs
  let maxBacklogs: string | undefined;
  if (/no\s+(?:active\s+)?backlogs?|zero\s+backlogs?|0\s+backlogs?/i.test(text)) {
    maxBacklogs = "0";
  } else {
    const blMatch = text.match(/(?:max(?:imum)?\s+)?backlogs?[^0-9]{0,15}(\d+)/i);
    if (blMatch) maxBacklogs = blMatch[1];
  }

  // 6. Eligible Branches
  const branchIds = new Set<number>();
  if (!/\ball\s+branches\b/i.test(text)) {
    for (const bp of BRANCH_PATTERNS) {
      if (bp.pattern.test(text)) {
        for (const b of branches) {
          const bLower = b.name.toLowerCase();
          if (bp.keywords.some((kw) => bLower.includes(kw))) {
            branchIds.add(b.id);
          }
        }
      }
    }
  }

  // 7. Skills (mandatory if line mentions required/must/mandatory)
  const candidateNames = Array.from(
    new Set([...ALL_KNOWN_SKILLS, ...dbSkills.map((s) => s.name)]),
  );
  const foundSkills = new Map<
    string,
    { name: string; isMandatory: boolean; minimumProficiency: number }
  >();

  for (const line of lines) {
    const lowerLine = line.toLowerCase();
    const isMandLine = /\b(required|must|mandatory|essential|strong\s+in)\b/i.test(
      line,
    );
    const isPrefLine = /\b(preferred|bonus|nice\s+to\s+have|plus|good\s+to\s+have|optional)\b/i.test(
      line,
    );

    for (const skName of candidateNames) {
      if (skName.length < 2) continue;
      const escaped = skName
        .toLowerCase()
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
        .replace(/\\?\s+/g, "[\\s-]+");
      const prefix = skName.toLowerCase() === "css" ? "(?<!tailwind[\\s-]+)" : "";
      const regex = new RegExp(`(^|[^a-z0-9+#.])${prefix}${escaped}([^a-z0-9+#.]|$)`, "i");
      if (regex.test(lowerLine)) {
        const key = skName.toLowerCase();
        const prev = foundSkills.get(key);
        const mandatory = isPrefLine ? false : isMandLine || prev?.isMandatory || false;
        foundSkills.set(key, {
          name: skName,
          isMandatory: mandatory,
          minimumProficiency: mandatory ? 3 : 2,
        });
      }
    }
  }

  // 8. Rounds detection
  const rounds: { name: string; roundType: string; instructions: string }[] = [];
  if (/\b(online\s+assessment|oa|coding\s+test|aptitude\s+test|hackerrank)\b/i.test(text)) {
    rounds.push({
      name: "Online Assessment (OA)",
      roundType: "online_test",
      instructions: "Aptitude + Coding / MCQs",
    });
  }
  if (/\b(group\s+discussion|gd)\b/i.test(text)) {
    rounds.push({
      name: "Group Discussion",
      roundType: "group_discussion",
      instructions: "Communication and problem-solving evaluation",
    });
  }
  if (/\b(technical\s+(?:round|interview)|tech\s+round|system\s+design)\b/i.test(text)) {
    rounds.push({
      name: "Technical Interview",
      roundType: "technical",
      instructions: "DSA, DBMS, and role-specific technical questions",
    });
  }
  if (/\b(hr\s+(?:round|interview)|managerial\s+round)\b/i.test(text)) {
    rounds.push({
      name: "HR Interview",
      roundType: "hr",
      instructions: "Culture fit & compensation discussion",
    });
  }

  return {
    title,
    ctc,
    minCgpa,
    minTenthPct,
    minTwelfthPct,
    maxBacklogs,
    branchIds: Array.from(branchIds),
    skills: Array.from(foundSkills.values()).slice(0, 14),
    rounds,
  };
}
