export type SkillEvidence = {
  skillId: number;
  skillName: string;
  isMandatory: boolean;
  requiredProficiency: number;
  currentProficiency: number;
  status: "proven" | "weak" | "missing";
  matchedVia: "profile_skill" | "project_evidence" | "semantic_alias" | "none";
  evidenceSnippet?: string;
};

export type SemanticJobMatch = {
  semanticScore: number; // 0..100
  mandatoryCoverage: number; // 0..100
  preferredCoverage: number; // 0..100
  provenSkills: SkillEvidence[];
  weakSkills: SkillEvidence[];
  missingMandatory: SkillEvidence[];
  missingPreferred: SkillEvidence[];
  engine: "local_semantic" | "minilm_fastapi";
};

// Concept equivalence groups so implicit resume/project phrasing matches job requirements
const SEMANTIC_CONCEPTS: string[][] = [
  ["postgresql", "postgres", "relational database", "rdbms", "sql", "joins", "indexing", "3nf", "bcnf", "dbms"],
  ["mysql", "mariadb", "sql", "rdbms", "relational database"],
  ["mongodb", "nosql", "document database", "mongoose", "aggregation"],
  ["javascript", "js", "es6", "ecmascript", "vanilla js"],
  ["typescript", "ts", "type-safe", "static typing", "zod"],
  ["react", "reactjs", "react.js", "hooks", "jsx", "tsx", "component"],
  ["next.js", "nextjs", "ssr", "app router", "server components", "server actions"],
  ["node.js", "nodejs", "node", "express", "express.js", "backend api"],
  ["python", "py", "fastapi", "django", "flask", "pydantic"],
  ["fastapi", "rest api", "uvicorn", "pydantic", "real-time inference"],
  ["rest api", "restful", "http api", "endpoints", "json api", "graphql"],
  ["docker", "container", "containerization", "dockerfile", "docker compose"],
  ["kubernetes", "k8s", "container orchestration", "helm", "clusters"],
  ["aws", "amazon web services", "ec2", "s3", "rds", "lambda", "cloud"],
  ["git", "github", "version control", "pull request", "branching"],
  ["data structures", "dsa", "arrays", "trees", "graphs", "linked list", "hash map", "leetcode"],
  ["algorithms", "dsa", "dynamic programming", "dp", "sorting", "searching", "greedy", "recursion"],
  ["operating systems", "os", "threads", "processes", "deadlock", "scheduling", "paging", "memory management"],
  ["computer networks", "cn", "tcp", "udp", "http", "dns", "sockets", "osi"],
  ["machine learning", "ml", "scikit-learn", "sklearn", "classification", "regression", "tf-idf", "cosine similarity"],
  ["deep learning", "neural network", "pytorch", "tensorflow", "cnn", "transformer"],
  ["redis", "caching", "in-memory cache", "pub/sub"],
  ["tailwind css", "tailwind", "utility css", "responsive ui"],
  ["jwt", "authentication", "oauth", "rbac", "role-based access", "auth"],
  ["websockets", "socket.io", "real-time", "bidirectional"],
];

function expandTerms(skillName: string): string[] {
  const lower = skillName.trim().toLowerCase();
  const terms = new Set<string>([lower]);
  for (const group of SEMANTIC_CONCEPTS) {
    if (group.includes(lower) || group.some((g) => lower.includes(g))) {
      for (const term of group) terms.add(term);
    }
  }
  return Array.from(terms);
}

function findEvidenceSnippet(
  terms: string[],
  sentences: string[],
): { matchedTerm: string; snippet: string; exact: boolean } | null {
  if (terms.length === 0 || sentences.length === 0) return null;
  const primary = terms[0];

  // Exact match on primary skill name first
  for (const sentence of sentences) {
    const lower = sentence.toLowerCase();
    const escaped = primary.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`(^|[^a-z0-9+#.])${escaped}([^a-z0-9+#.]|$)`, "i");
    if (regex.test(lower)) {
      return {
        matchedTerm: primary,
        snippet: sentence.length > 150 ? `${sentence.slice(0, 147)}...` : sentence,
        exact: true,
      };
    }
  }

  // Semantic synonym / concept match in project or resume text
  for (const term of terms.slice(1)) {
    if (term.length < 3) continue;
    for (const sentence of sentences) {
      const lower = sentence.toLowerCase();
      if (lower.includes(term)) {
        return {
          matchedTerm: term,
          snippet: sentence.length > 150 ? `${sentence.slice(0, 147)}...` : sentence,
          exact: false,
        };
      }
    }
  }

  return null;
}

export function evaluateSemanticJobMatch(input: {
  studentSkills: { skillId: number; skillName: string; proficiency: number }[];
  projects: { title: string; description: string | null }[];
  resumeText?: string | null;
  requiredSkills: {
    skillId: number;
    skillName: string;
    isMandatory: boolean;
    minimumProficiency: number;
  }[];
}): SemanticJobMatch {
  const skillById = new Map(input.studentSkills.map((s) => [s.skillId, s]));
  const skillByLower = new Map(
    input.studentSkills.map((s) => [s.skillName.trim().toLowerCase(), s]),
  );

  // Split projects + resume into clean evidence sentences
  const sentences: string[] = [];
  for (const p of input.projects) {
    const combined = `${p.title}. ${p.description ?? ""}`;
    for (const line of combined.split(/[\n•●▪◦‣]+/)) {
      const clean = line.trim();
      if (clean.length >= 10) sentences.push(clean);
    }
  }
  if (input.resumeText) {
    for (const line of input.resumeText.split(/[\n•●▪◦‣]+/)) {
      const clean = line.trim();
      if (clean.length >= 10 && clean.length <= 260) sentences.push(clean);
    }
  }

  const provenSkills: SkillEvidence[] = [];
  const weakSkills: SkillEvidence[] = [];
  const missingMandatory: SkillEvidence[] = [];
  const missingPreferred: SkillEvidence[] = [];

  let mandatoryWeightSum = 0;
  let mandatoryEarned = 0;
  let preferredWeightSum = 0;
  let preferredEarned = 0;

  for (const req of input.requiredSkills) {
    const terms = expandTerms(req.skillName);
    const directSkill =
      skillById.get(req.skillId) ??
      skillByLower.get(req.skillName.trim().toLowerCase());
    const evidence = findEvidenceSnippet(terms, sentences);

    const currentProf = directSkill?.proficiency ?? (evidence ? 2 : 0);

    let entry: SkillEvidence;
    if (directSkill && directSkill.proficiency >= req.minimumProficiency) {
      entry = {
        skillId: req.skillId,
        skillName: req.skillName,
        isMandatory: req.isMandatory,
        requiredProficiency: req.minimumProficiency,
        currentProficiency: directSkill.proficiency,
        status: "proven",
        matchedVia: "profile_skill",
        evidenceSnippet: evidence?.snippet,
      };
      provenSkills.push(entry);
    } else if (directSkill && directSkill.proficiency > 0) {
      entry = {
        skillId: req.skillId,
        skillName: req.skillName,
        isMandatory: req.isMandatory,
        requiredProficiency: req.minimumProficiency,
        currentProficiency: directSkill.proficiency,
        status: "weak",
        matchedVia: "profile_skill",
        evidenceSnippet: evidence?.snippet,
      };
      weakSkills.push(entry);
    } else if (evidence) {
      // Found proof inside project bullets / resume OCR even if not manually rated
      entry = {
        skillId: req.skillId,
        skillName: req.skillName,
        isMandatory: req.isMandatory,
        requiredProficiency: req.minimumProficiency,
        currentProficiency: currentProf,
        status: currentProf >= req.minimumProficiency ? "proven" : "weak",
        matchedVia: evidence.exact ? "project_evidence" : "semantic_alias",
        evidenceSnippet: evidence.snippet,
      };
      if (entry.status === "proven") provenSkills.push(entry);
      else weakSkills.push(entry);
    } else {
      entry = {
        skillId: req.skillId,
        skillName: req.skillName,
        isMandatory: req.isMandatory,
        requiredProficiency: req.minimumProficiency,
        currentProficiency: 0,
        status: "missing",
        matchedVia: "none",
      };
      if (req.isMandatory) missingMandatory.push(entry);
      else missingPreferred.push(entry);
    }

    const ratio = Math.min(1, entry.currentProficiency / Math.max(1, req.minimumProficiency));
    if (req.isMandatory) {
      mandatoryWeightSum += 1;
      mandatoryEarned += ratio;
    } else {
      preferredWeightSum += 1;
      preferredEarned += ratio;
    }
  }

  const mandatoryCoverage =
    mandatoryWeightSum > 0
      ? Math.round((mandatoryEarned / mandatoryWeightSum) * 100)
      : 100;
  const preferredCoverage =
    preferredWeightSum > 0
      ? Math.round((preferredEarned / preferredWeightSum) * 100)
      : 100;

  const totalWeight = mandatoryWeightSum * 2 + preferredWeightSum;
  const earnedWeight = mandatoryEarned * 2 + preferredEarned;
  const semanticScore =
    totalWeight > 0 ? Math.round((earnedWeight / totalWeight) * 100) : 85;

  return {
    semanticScore,
    mandatoryCoverage,
    preferredCoverage,
    provenSkills,
    weakSkills,
    missingMandatory,
    missingPreferred,
    engine: "local_semantic",
  };
}
