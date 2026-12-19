export type ParsedSkill = {
  name: string;
  category: string;
  proficiency: number;
};

export type ParsedProject = {
  title: string;
  subtitle?: string;
  timeframe?: string;
  description: string;
  skills: string[];
};

export type ParsedResumeResult = {
  skills: ParsedSkill[];
  projects: ParsedProject[];
  educationSummary?: string;
  tenthPctHint?: string;
};

export const KNOWN_SKILLS_BY_CATEGORY: Record<string, string[]> = {
  Languages: [
    "TypeScript",
    "JavaScript",
    "Python",
    "Java",
    "C++",
    "C#",
    "Go",
    "Rust",
    "PHP",
    "Ruby",
    "Kotlin",
    "Swift",
    "SQL",
    "HTML",
    "CSS",
  ],
  Frameworks: [
    "Next.js",
    "React",
    "Node.js",
    "Express",
    "FastAPI",
    "Django",
    "Flask",
    "Spring Boot",
    "Angular",
    "Vue.js",
    "Astro",
    "Tailwind CSS",
    "Bootstrap",
    "GraphQL",
    "REST API",
    "Zod",
    "Tldraw",
    "WebSockets",
  ],
  Databases: [
    "PostgreSQL",
    "MySQL",
    "MongoDB",
    "Redis",
    "SQLite",
    "Supabase",
    "Appwrite",
    "Firebase",
    "Prisma",
    "Drizzle ORM",
    "Oracle",
  ],
  "Cloud & Tools": [
    "AWS",
    "Azure",
    "GCP",
    "Vercel",
    "Cloudflare",
    "Docker",
    "Kubernetes",
    "Git",
    "GitHub",
    "Linux",
    "Sentry",
    "Algolia",
    "CI/CD",
    "Nginx",
    "JWT",
    "Google Drive API",
  ],
  "AI / ML": [
    "Machine Learning",
    "Deep Learning",
    "Scikit-learn",
    "TensorFlow",
    "PyTorch",
    "Pandas",
    "NumPy",
    "TF-IDF",
    "Cosine Similarity",
    "Fuzzy Matching",
    "NLP",
    "LLM",
    "MCP",
    "OpenCV",
  ],
  "Core CS": [
    "Data Structures",
    "Algorithms",
    "DBMS",
    "Operating Systems",
    "Computer Networks",
    "System Design",
    "OOP",
    "SSR",
  ],
};

const SKILL_CATEGORY_LOOKUP = new Map<string, { name: string; category: string }>();
for (const [category, names] of Object.entries(KNOWN_SKILLS_BY_CATEGORY)) {
  for (const name of names) {
    SKILL_CATEGORY_LOOKUP.set(name.toLowerCase(), { name, category });
  }
}

const SECTION_HEADINGS: { key: string; pattern: RegExp }[] = [
  { key: "summary", pattern: /^(?:professional\s+)?(?:summary|objective|profile|about)$/i },
  {
    key: "skills",
    pattern:
      /^(?:technical\s+skills|skills(?:\s*&\s*tools)?|core\s+competencies|tech\s+stack|technologies)$/i,
  },
  {
    key: "experience",
    pattern:
      /^(?:professional\s+experience|work\s+experience|experience|internships?|employment(?:\s+history)?)$/i,
  },
  {
    key: "projects",
    pattern:
      /^(?:key\s+projects|academic\s+projects|personal\s+projects|selected\s+projects|notable\s+projects|projects|open\s+source(?:\s+projects)?)$/i,
  },
  { key: "education", pattern: /^(?:education|academic\s+background|academics)$/i },
  {
    key: "certifications",
    pattern: /^(?:certifications?|licenses?|achievements?|awards?|honors?|publications?|extracurriculars?)$/i,
  },
];

const BULLET_REGEX = /^[•●▪◦‣\-*]\s+/;
const DATE_RANGE_REGEX =
  /\b((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}\s*[–—\-]\s*(?:Present|Current|Ongoing|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+\d{4})|\d{4}\s*[–—\-]\s*(?:Present|Current|\d{4}))$/i;

function normalizeLine(line: string): string {
  return line
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function matchSectionHeading(line: string): string | null {
  const cleaned = line.replace(/[:\-–—_]+$/g, "").trim();
  if (!cleaned || cleaned.length > 42) return null;
  for (const h of SECTION_HEADINGS) {
    if (h.pattern.test(cleaned)) return h.key;
  }
  return null;
}

function splitResumeSections(rawText: string): Record<string, string[]> {
  const sections: Record<string, string[]> = { _header: [] };
  let current = "_header";

  const lines = rawText.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  for (const rawLine of lines) {
    const line = normalizeLine(rawLine);
    if (!line) continue;

    const heading = matchSectionHeading(line);
    if (heading) {
      current = heading;
      if (!sections[current]) sections[current] = [];
      continue;
    }

    if (!sections[current]) sections[current] = [];
    sections[current].push(line);
  }

  return sections;
}

function cleanSkillToken(raw: string): string {
  let s = raw
    .replace(/\s*\([^)]*\)\s*/g, " ") // Remove "(ES6+)" etc.
    .replace(/\s+\d+(?:\.\d+)*\+?\s*$/, "") // Remove trailing version like "Next.js 15", "React 19"
    .replace(/[•●▪◦‣.;:]+$/g, "")
    .trim();

  // Preserve canonical casing if known
  const known = SKILL_CATEGORY_LOOKUP.get(s.toLowerCase());
  if (known) return known.name;

  // Map common aliases
  if (/^js$/i.test(s)) return "JavaScript";
  if (/^ts$/i.test(s)) return "TypeScript";
  if (/^postgres$/i.test(s)) return "PostgreSQL";
  if (/^node$/i.test(s)) return "Node.js";
  if (/^next$/i.test(s)) return "Next.js";
  if (/^tailwind$/i.test(s)) return "Tailwind CSS";
  if (/^sklearn$/i.test(s)) return "Scikit-learn";
  if (/^model context protocol$/i.test(s)) return "MCP";

  return s;
}

function findMentionedSkills(
  text: string,
  extraSkillNames: { name: string; category: string }[],
): { name: string; category: string }[] {
  const lowerText = text.toLowerCase();
  const seen = new Set<string>();
  const matches: { name: string; category: string }[] = [];

  const allCandidates: { name: string; category: string }[] = [
    ...Array.from(SKILL_CATEGORY_LOOKUP.values()),
    ...extraSkillNames,
  ];

  for (const cand of allCandidates) {
    const key = cand.name.toLowerCase();
    if (seen.has(key) || cand.name.length < 2) continue;
    const escaped = cand.name
      .toLowerCase()
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      .replace(/\\?\s+/g, "[\\s-]+");
    const prefix = key === "css" ? "(?<!tailwind[\\s-]+)" : "";
    const regex = new RegExp(`(^|[^a-z0-9+#.])${prefix}${escaped}([^a-z0-9+#.]|$)`, "i");
    if (regex.test(lowerText)) {
      seen.add(key);
      matches.push(cand);
    }
  }

  return matches;
}

function parseSkillsFromSection(
  skillLines: string[],
  rawText: string,
  masterSkills: { name: string; category: string | null }[],
): ParsedSkill[] {
  const skillMap = new Map<string, ParsedSkill>();

  const addSkill = (rawName: string, category: string, proficiency = 3) => {
    const cleaned = cleanSkillToken(rawName);
    if (!cleaned || cleaned.length < 2 || cleaned.length > 35) return;
    if (/^(and|or|with|using|etc|tools|other|basic)$/i.test(cleaned)) return;

    const key = cleaned.toLowerCase();
    const known = SKILL_CATEGORY_LOOKUP.get(key);
    const finalName = known?.name ?? cleaned;
    const finalCategory = known?.category ?? category;

    if (!skillMap.has(key)) {
      skillMap.set(key, {
        name: finalName,
        category: finalCategory,
        proficiency,
      });
    }
  };

  // 1. Parse categorized lines from Technical Skills section: e.g. "Frameworks: Next.js 15, React 19, FastAPI"
  for (const line of skillLines) {
    const colonIdx = line.indexOf(":");
    if (colonIdx > 0 && colonIdx < 28) {
      const categoryLabel = line.slice(0, colonIdx).replace(BULLET_REGEX, "").trim();
      const itemsPart = line.slice(colonIdx + 1).trim();
      const tokens = itemsPart.split(/[,;|•]+/);
      for (const token of tokens) {
        addSkill(token, categoryLabel || "Technical", 4);
      }
    } else {
      const tokens = line.replace(BULLET_REGEX, "").split(/[,;|•]+/);
      for (const token of tokens) {
        addSkill(token, "Technical", 3);
      }
    }
  }

  // 2. Also match known skills & DB master skills anywhere across the full resume text
  const masterMapped = masterSkills.map((s) => ({
    name: s.name,
    category: s.category || "General",
  }));
  const globalMatches = findMentionedSkills(rawText, masterMapped);
  for (const m of globalMatches) {
    if (!skillMap.has(m.name.toLowerCase())) {
      skillMap.set(m.name.toLowerCase(), {
        name: m.name,
        category: m.category,
        proficiency: 3,
      });
    }
  }

  return Array.from(skillMap.values()).sort((a, b) =>
    a.category.localeCompare(b.category) || a.name.localeCompare(b.name),
  );
}

function isProjectHeaderLine(line: string, hasCurrentProject: boolean): boolean {
  if (BULLET_REGEX.test(line)) return false;

  // Contains a date range at the end — strong signal of a project header
  if (DATE_RANGE_REGEX.test(line)) return true;

  // Contains em-dash/en-dash/pipe separating title and subtitle and isn't a long sentence
  if (
    line.length <= 120 &&
    !/[.!?]$/.test(line) &&
    /\s+[—–|]\s+/.test(line)
  ) {
    return true;
  }

  // First line of Projects section with short title format
  if (!hasCurrentProject && line.length <= 80 && !/[.!?]$/.test(line)) {
    return true;
  }

  // Short title ending with tech stack or subtitle (not a wrapped continuation fragment)
  if (
    line.length <= 65 &&
    /^[A-Z0-9]/.test(line) &&
    !/[.!?,;]$/.test(line) &&
    !line.includes("  ") &&
    line.split(" ").length <= 8
  ) {
    // Avoid mistaking short wrapped bullet tails like "70%." or "across departments."
    if (/^\d+%/.test(line)) return false;
    return /^[A-Z]/.test(line) && !/^(and|or|by|for|with|using|across|of|to|in)\b/i.test(line);
  }

  return false;
}

function parseProjectsFromSection(
  projectLines: string[],
  knownSkillPool: { name: string; category: string }[],
): ParsedProject[] {
  const drafts: {
    title: string;
    subtitle?: string;
    timeframe?: string;
    bullets: string[];
  }[] = [];

  for (const line of projectLines) {
    if (BULLET_REGEX.test(line)) {
      const bulletText = line.replace(BULLET_REGEX, "").trim();
      if (drafts.length > 0 && bulletText) {
        drafts[drafts.length - 1].bullets.push(bulletText);
      }
      continue;
    }

    if (isProjectHeaderLine(line, drafts.length > 0)) {
      let timeframe: string | undefined;
      let headerBody = line;
      const dateMatch = line.match(DATE_RANGE_REGEX);
      if (dateMatch) {
        timeframe = dateMatch[1].trim();
        headerBody = line.slice(0, dateMatch.index).replace(/[—–\-|,\s]+$/, "").trim();
      }

      const sepMatch = headerBody.split(/\s+[—–|]\s+/);
      const title = sepMatch[0]?.trim() || headerBody;
      const subtitle = sepMatch.slice(1).join(" — ").trim() || undefined;

      drafts.push({
        title,
        subtitle,
        timeframe,
        bullets: [],
      });
    } else if (drafts.length > 0) {
      // Wrapped continuation of the last bullet or subtitle
      const current = drafts[drafts.length - 1];
      if (current.bullets.length > 0) {
        current.bullets[current.bullets.length - 1] += ` ${line}`;
      } else {
        current.bullets.push(line);
      }
    }
  }

  return drafts
    .filter((d) => d.title.length >= 2)
    .map((d) => {
      const combinedText = [d.title, d.subtitle, ...d.bullets]
        .filter(Boolean)
        .join(" ");
      const matchedSkills = findMentionedSkills(combinedText, knownSkillPool).map(
        (s) => s.name,
      );

      const fullTitle = d.subtitle ? `${d.title} — ${d.subtitle}` : d.title;
      const description = d.bullets.map((b) => `• ${b}`).join("\n");

      return {
        title: fullTitle,
        subtitle: d.subtitle,
        timeframe: d.timeframe,
        description: description || d.subtitle || "",
        skills: Array.from(new Set(matchedSkills)),
      };
    });
}

export function parseResumeText(
  rawText: string,
  masterSkills: { name: string; category: string | null }[] = [],
): ParsedResumeResult {
  const sections = splitResumeSections(rawText);
  const skillLines = sections.skills ?? [];
  const projectLines = sections.projects ?? [];
  const educationLines = sections.education ?? [];

  const skills = parseSkillsFromSection(skillLines, rawText, masterSkills);

  const combinedSkillPool = [
    ...skills.map((s) => ({ name: s.name, category: s.category })),
    ...masterSkills.map((s) => ({ name: s.name, category: s.category || "General" })),
  ];

  const projects = parseProjectsFromSection(projectLines, combinedSkillPool);

  let tenthPctHint: string | undefined;
  const eduText = educationLines.join("\n");
  const tenthMatch = eduText.match(/(?:class\s*10|10th|ssc|secondary)[^0-9]{0,20}(\d{2}(?:\.\d{1,2})?)\s*%/i);
  if (tenthMatch) {
    tenthPctHint = tenthMatch[1];
  }

  return {
    skills,
    projects,
    educationSummary: educationLines[0],
    tenthPctHint,
  };
}

/**
 * Groups pdfjs text items by Y-coordinate so headings, project titles,
 * and bullets keep their original line structure instead of collapsing to one line.
 */
export function reconstructLinesFromPdfItems(items: unknown[]): string {
  const positioned: { str: string; x: number; y: number }[] = [];

  for (const raw of items) {
    if (typeof raw !== "object" || raw === null) continue;
    const item = raw as { str?: string; transform?: number[] };
    const str = item.str?.trim();
    if (!str) continue;
    const x = Array.isArray(item.transform) ? Number(item.transform[4] ?? 0) : 0;
    const y = Array.isArray(item.transform) ? Number(item.transform[5] ?? 0) : 0;
    positioned.push({ str, x, y });
  }

  if (positioned.length === 0) return "";

  // Group items within ~3px vertical tolerance into the same line
  positioned.sort((a, b) => b.y - a.y || a.x - b.x);
  const lines: { y: number; parts: { x: number; str: string }[] }[] = [];

  for (const p of positioned) {
    const existing = lines.find((l) => Math.abs(l.y - p.y) <= 3.5);
    if (existing) {
      existing.parts.push({ x: p.x, str: p.str });
    } else {
      lines.push({ y: p.y, parts: [{ x: p.x, str: p.str }] });
    }
  }

  return lines
    .map((line) =>
      line.parts
        .sort((a, b) => a.x - b.x)
        .map((p) => p.str)
        .join(" ")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter(Boolean)
    .join("\n");
}
