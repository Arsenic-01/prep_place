export type LectureItem = {
  id: string;
  title: string;
  channel: string;
  topic: string;
  tags: string[];
  description: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  duration: string;
  url: string;
  source: "youtube" | "database";
};

export type SkillGapTarget = {
  skillName: string;
  isMandatory: boolean;
  currentProficiency: number;
  requiredProficiency: number;
  jobTitles: string[];
};

export type RecommendedLecture = LectureItem & {
  similarityScore: number; // 0..100 normalized TF-IDF cosine + priority score
  matchedSkills: string[];
  targetJobs: string[];
  priority: "high" | "medium" | "low";
};

export const YOUTUBE_LECTURE_CATALOG: LectureItem[] = [
  {
    id: "yt-dsa-striver",
    title: "Striver A2Z DSA Course (Arrays, Trees, Graphs, DP)",
    channel: "take U forward",
    topic: "Data Structures & Algorithms",
    tags: ["data structures", "algorithms", "dsa", "c++", "java", "coding interview", "online assessment", "oa"],
    description: "Structured placement DSA sheet covering arrays, recursion, trees, graphs, greedy, and dynamic programming.",
    difficulty: "intermediate",
    duration: "Playlist",
    url: "https://www.youtube.com/results?search_query=Striver+A2Z+DSA+Course+playlist",
    source: "youtube",
  },
  {
    id: "yt-dsa-neetcode",
    title: "NeetCode 150 — Coding Interview Patterns",
    channel: "NeetCode",
    topic: "Data Structures & Algorithms",
    tags: ["algorithms", "data structures", "dsa", "python", "leetcode", "interview", "oa"],
    description: "Pattern-based solutions for sliding window, two pointers, trees, graphs, heaps, and dynamic programming.",
    difficulty: "intermediate",
    duration: "Playlist",
    url: "https://www.youtube.com/results?search_query=NeetCode+150+playlist",
    source: "youtube",
  },
  {
    id: "yt-dbms-gatesmashers",
    title: "DBMS Complete Playlist (Normalization, ACID, Transactions, Indexing)",
    channel: "Gate Smashers",
    topic: "DBMS",
    tags: ["dbms", "database", "sql", "normalization", "bcnf", "acid", "transactions", "indexing", "er diagram"],
    description: "Covers relational algebra, 1NF to BCNF normalization, concurrency control, indexing, and B+ trees for interviews.",
    difficulty: "beginner",
    duration: "Playlist",
    url: "https://www.youtube.com/results?search_query=Gate+Smashers+DBMS+complete+playlist",
    source: "youtube",
  },
  {
    id: "yt-sql-postgres",
    title: "PostgreSQL & SQL Full Course (Joins, Window Functions, CTEs)",
    channel: "freeCodeCamp",
    topic: "SQL & PostgreSQL",
    tags: ["sql", "postgresql", "postgres", "mysql", "database", "joins", "dbms", "queries"],
    description: "Hands-on SQL querying covering joins, aggregations, subqueries, CTEs, window functions, and schema design.",
    difficulty: "beginner",
    duration: "4h 20m",
    url: "https://www.youtube.com/results?search_query=freeCodeCamp+PostgreSQL+full+course",
    source: "youtube",
  },
  {
    id: "yt-os-gatesmashers",
    title: "Operating Systems Full Playlist (Scheduling, Deadlocks, Paging)",
    channel: "Gate Smashers",
    topic: "Operating Systems",
    tags: ["operating systems", "os", "deadlocks", "paging", "threads", "concurrency", "virtual memory"],
    description: "Core OS interview concepts including CPU scheduling, process synchronization, semaphores, and memory management.",
    difficulty: "beginner",
    duration: "Playlist",
    url: "https://www.youtube.com/results?search_query=Gate+Smashers+Operating+Systems+playlist",
    source: "youtube",
  },
  {
    id: "yt-cn-kunal",
    title: "Computer Networks Full Course (TCP/IP, HTTP, DNS, Routing)",
    channel: "Kunal Kushwaha",
    topic: "Computer Networks",
    tags: ["computer networks", "cn", "http", "tcp", "dns", "networking", "rest api"],
    description: "Clear walkthrough of OSI model, TCP vs UDP, HTTP/HTTPS, DNS, and socket fundamentals.",
    difficulty: "beginner",
    duration: "4h 05m",
    url: "https://www.youtube.com/results?search_query=Kunal+Kushwaha+Computer+Networks+course",
    source: "youtube",
  },
  {
    id: "yt-sysdesign-gaurav",
    title: "System Design Fundamentals (Load Balancing, Caching, Sharding)",
    channel: "Gaurav Sen",
    topic: "System Design",
    tags: ["system design", "scalability", "caching", "redis", "load balancing", "sharding", "microservices"],
    description: "Practical architecture topics including horizontal scaling, consistent hashing, databases, and queues.",
    difficulty: "advanced",
    duration: "Playlist",
    url: "https://www.youtube.com/results?search_query=Gaurav+Sen+System+Design+playlist",
    source: "youtube",
  },
  {
    id: "yt-ts-freecodecamp",
    title: "TypeScript & JavaScript Full Course",
    channel: "freeCodeCamp",
    topic: "TypeScript & JavaScript",
    tags: ["typescript", "javascript", "es6", "frontend", "backend", "web development", "node.js"],
    description: "Covers JS closures, async/await, event loop, TypeScript generics, narrowing, and type-safe APIs.",
    difficulty: "beginner",
    duration: "5h 00m",
    url: "https://www.youtube.com/results?search_query=freeCodeCamp+TypeScript+full+course",
    source: "youtube",
  },
  {
    id: "yt-react-next",
    title: "Next.js App Router & React Complete Course",
    channel: "Codevolution",
    topic: "React & Next.js",
    tags: ["react", "next.js", "nextjs", "frontend", "full stack", "ssr", "tailwind css", "html", "css"],
    description: "Covers React hooks, Server Components, App Router, data fetching, Server Actions, and caching.",
    difficulty: "intermediate",
    duration: "Playlist",
    url: "https://www.youtube.com/results?search_query=Codevolution+Next.js+App+Router+tutorial+playlist",
    source: "youtube",
  },
  {
    id: "yt-node-rest",
    title: "Node.js, Express & REST API Backend Masterclass",
    channel: "Piyush Garg",
    topic: "Node.js & REST APIs",
    tags: ["node.js", "nodejs", "express", "rest api", "backend", "jwt", "authentication", "websockets"],
    description: "Builds production-style REST APIs with middleware, authentication, JWT, error handling, and database layers.",
    difficulty: "intermediate",
    duration: "Playlist",
    url: "https://www.youtube.com/results?search_query=Piyush+Garg+Node.js+playlist",
    source: "youtube",
  },
  {
    id: "yt-python-fastapi",
    title: "Python & FastAPI Complete Course",
    channel: "freeCodeCamp",
    topic: "Python & FastAPI",
    tags: ["python", "fastapi", "django", "flask", "rest api", "backend", "pydantic", "sql"],
    description: "Learn FastAPI routing, Pydantic validation, async endpoints, PostgreSQL integration, and JWT auth.",
    difficulty: "intermediate",
    duration: "6h 00m",
    url: "https://www.youtube.com/results?search_query=freeCodeCamp+FastAPI+Python+API+course",
    source: "youtube",
  },
  {
    id: "yt-java-spring",
    title: "Java & Spring Boot Backend Full Course",
    channel: "Telusko",
    topic: "Java & Spring Boot",
    tags: ["java", "spring boot", "oop", "backend", "rest api", "sql", "microservices"],
    description: "Covers Core Java OOP, collections, Spring Boot controllers, JPA, Hibernate, and REST services.",
    difficulty: "intermediate",
    duration: "Playlist",
    url: "https://www.youtube.com/results?search_query=Telusko+Spring+Boot+Java+playlist",
    source: "youtube",
  },
  {
    id: "yt-mongo-redis",
    title: "MongoDB & NoSQL Databases Crash Course",
    channel: "freeCodeCamp",
    topic: "MongoDB & NoSQL",
    tags: ["mongodb", "nosql", "redis", "database", "aggregation", "indexing", "backend"],
    description: "Covers document modeling, CRUD queries, indexing strategies, and aggregation pipelines in MongoDB.",
    difficulty: "beginner",
    duration: "2h 00m",
    url: "https://www.youtube.com/results?search_query=freeCodeCamp+MongoDB+full+course",
    source: "youtube",
  },
  {
    id: "yt-docker-k8s",
    title: "Docker & Kubernetes Tutorial for Beginners",
    channel: "TechWorld with Nana",
    topic: "Docker & Kubernetes",
    tags: ["docker", "kubernetes", "devops", "containers", "ci/cd", "linux", "cloud"],
    description: "Practical containerization, Dockerfiles, Docker Compose, deployments, services, and cluster basics.",
    difficulty: "intermediate",
    duration: "3h 30m",
    url: "https://www.youtube.com/results?search_query=TechWorld+with+Nana+Docker+tutorial",
    source: "youtube",
  },
  {
    id: "yt-aws-cloud",
    title: "AWS Certified Cloud Practitioner Full Course",
    channel: "freeCodeCamp",
    topic: "AWS & Cloud",
    tags: ["aws", "cloud", "ec2", "s3", "rds", "iam", "cloudflare", "vercel", "devops"],
    description: "Foundations of AWS compute, storage, networking, IAM security, and deploying web applications.",
    difficulty: "beginner",
    duration: "4h 00m",
    url: "https://www.youtube.com/results?search_query=freeCodeCamp+AWS+Cloud+Practitioner+course",
    source: "youtube",
  },
  {
    id: "yt-git-linux",
    title: "Git, GitHub & Linux Command Line Essentials",
    channel: "Kunal Kushwaha",
    topic: "Git & Linux",
    tags: ["git", "github", "linux", "bash", "version control", "ci/cd", "devops"],
    description: "Branching, rebasing, pull requests, merge conflicts, and daily Linux shell commands.",
    difficulty: "beginner",
    duration: "1h 45m",
    url: "https://www.youtube.com/results?search_query=Kunal+Kushwaha+Git+and+GitHub+tutorial",
    source: "youtube",
  },
  {
    id: "yt-ml-campusx",
    title: "Machine Learning & Scikit-learn (100 Days of ML)",
    channel: "CampusX",
    topic: "Machine Learning",
    tags: ["machine learning", "scikit-learn", "python", "pandas", "numpy", "tf-idf", "cosine similarity", "nlp"],
    description: "Intuitive lectures on regression, classification, feature engineering, TF-IDF, recommendation systems, and evaluation metrics.",
    difficulty: "intermediate",
    duration: "Playlist",
    url: "https://www.youtube.com/results?search_query=CampusX+100+Days+of+Machine+Learning+playlist",
    source: "youtube",
  },
  {
    id: "yt-tailwind-css",
    title: "Tailwind CSS & Responsive UI Crash Course",
    channel: "Traversy Media",
    topic: "HTML, CSS & Tailwind",
    tags: ["tailwind css", "css", "html", "frontend", "responsive", "ui", "bootstrap"],
    description: "Build responsive layouts using flexbox, grid, utility classes, dark mode, and component patterns.",
    difficulty: "beginner",
    duration: "1h 35m",
    url: "https://www.youtube.com/results?search_query=Traversy+Media+Tailwind+CSS+crash+course",
    source: "youtube",
  },
  {
    id: "yt-prisma-supabase",
    title: "Prisma ORM & Supabase PostgreSQL Tutorial",
    channel: "Web Dev Simplified",
    topic: "ORMs & BaaS",
    tags: ["prisma", "supabase", "drizzle orm", "postgresql", "appwrite", "authentication", "full stack"],
    description: "Schema design, migrations, relational queries, authentication, and row-level security with modern ORMs.",
    difficulty: "intermediate",
    duration: "1h 20m",
    url: "https://www.youtube.com/results?search_query=Prisma+ORM+Supabase+PostgreSQL+tutorial",
    source: "youtube",
  },
  {
    id: "yt-oop-core",
    title: "Object-Oriented Programming (OOP) for Placements",
    channel: "Love Babbar",
    topic: "OOP",
    tags: ["oop", "object oriented", "c++", "java", "python", "polymorphism", "inheritance", "interview"],
    description: "Covers encapsulation, inheritance, polymorphism, abstraction, and common technical interview questions.",
    difficulty: "beginner",
    duration: "2h 15m",
    url: "https://www.youtube.com/results?search_query=Love+Babbar+OOPs+in+one+shot",
    source: "youtube",
  },
];

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, " ")
    .split(/[\s,/|]+/)
    .map((t) => t.replace(/^[-.]+|[-.]+$/g, ""))
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

const STOP_WORDS = new Set([
  "and",
  "the",
  "for",
  "with",
  "that",
  "this",
  "from",
  "your",
  "are",
  "will",
  "can",
  "all",
  "into",
  "using",
  "used",
  "based",
  "course",
  "full",
  "playlist",
  "tutorial",
  "covers",
  "learn",
  "complete",
]);

function computeTermFreq(tokens: string[]): Map<string, number> {
  const tf = new Map<string, number>();
  for (const token of tokens) {
    tf.set(token, (tf.get(token) ?? 0) + 1);
  }
  const maxFreq = Math.max(1, ...tf.values());
  for (const [k, v] of tf.entries()) {
    tf.set(k, v / maxFreq);
  }
  return tf;
}

function cosineSimilarity(
  a: Map<string, number>,
  b: Map<string, number>,
): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (const [term, valA] of a.entries()) {
    normA += valA * valA;
    const valB = b.get(term);
    if (valB) dot += valA * valB;
  }
  for (const valB of b.values()) {
    normB += valB * valB;
  }

  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Ranks YouTube lectures & DB learning resources against a student's skill gaps
 * and upcoming job requirements using TF-IDF weighting and cosine similarity.
 */
export function recommendLecturesTfIdf(
  gaps: SkillGapTarget[],
  extraDbLectures: LectureItem[] = [],
  limit = 10,
): RecommendedLecture[] {
  const catalog = [...extraDbLectures, ...YOUTUBE_LECTURE_CATALOG];

  // If no explicit gaps exist yet, default to core placement fundamentals
  const effectiveGaps: SkillGapTarget[] =
    gaps.length > 0
      ? gaps
      : [
          {
            skillName: "Data Structures",
            isMandatory: true,
            currentProficiency: 0,
            requiredProficiency: 3,
            jobTitles: ["General Placement Prep"],
          },
          {
            skillName: "DBMS",
            isMandatory: true,
            currentProficiency: 0,
            requiredProficiency: 3,
            jobTitles: ["General Placement Prep"],
          },
          {
            skillName: "SQL",
            isMandatory: true,
            currentProficiency: 0,
            requiredProficiency: 3,
            jobTitles: ["General Placement Prep"],
          },
          {
            skillName: "Operating Systems",
            isMandatory: false,
            currentProficiency: 0,
            requiredProficiency: 2,
            jobTitles: ["General Placement Prep"],
          },
          {
            skillName: "Computer Networks",
            isMandatory: false,
            currentProficiency: 0,
            requiredProficiency: 2,
            jobTitles: ["General Placement Prep"],
          },
        ];

  // Build weighted query tokens from gaps
  const queryTokens: string[] = [];
  for (const gap of effectiveGaps) {
    const severity = Math.max(1, gap.requiredProficiency - gap.currentProficiency);
    const weight = severity * (gap.isMandatory ? 2 : 1) + Math.min(2, gap.jobTitles.length - 1);
    const tokens = tokenize(gap.skillName);
    for (let i = 0; i < weight; i++) {
      queryTokens.push(...tokens);
    }
  }

  // Document tokens for every lecture
  const docTokenLists = catalog.map((item) =>
    tokenize(
      `${item.topic} ${item.title} ${item.tags.join(" ")} ${item.tags.join(" ")} ${item.description}`,
    ),
  );

  // IDF across catalog + query
  const totalDocs = docTokenLists.length + 1;
  const df = new Map<string, number>();
  for (const tokens of [...docTokenLists, queryTokens]) {
    const unique = new Set(tokens);
    for (const term of unique) {
      df.set(term, (df.get(term) ?? 0) + 1);
    }
  }

  const toTfIdf = (tokens: string[]) => {
    const tf = computeTermFreq(tokens);
    const vec = new Map<string, number>();
    for (const [term, tfVal] of tf.entries()) {
      const idf = Math.log((totalDocs + 1) / ((df.get(term) ?? 0) + 1)) + 1;
      vec.set(term, tfVal * idf);
    }
    return vec;
  };

  const queryVec = toTfIdf(queryTokens);

  const scored: RecommendedLecture[] = catalog.map((item, idx) => {
    const docVec = toTfIdf(docTokenLists[idx]);
    const sim = cosineSimilarity(queryVec, docVec);

    const hay = `${item.topic} ${item.title} ${item.tags.join(" ")}`.toLowerCase();
    const matchedSkills = effectiveGaps
      .filter((g) => hay.includes(g.skillName.toLowerCase()))
      .map((g) => g.skillName);

    const targetJobs = Array.from(
      new Set(
        effectiveGaps
          .filter((g) => matchedSkills.includes(g.skillName))
          .flatMap((g) => g.jobTitles),
      ),
    );

    const hasMandatoryMatch = effectiveGaps.some(
      (g) => g.isMandatory && matchedSkills.includes(g.skillName),
    );

    const boost = matchedSkills.length > 0 ? 0.15 : 0;
    const mandatoryBoost = hasMandatoryMatch ? 0.12 : 0;
    const rawScore = Math.min(1, sim + boost + mandatoryBoost);
    const normalizedScore = Math.round(rawScore * 100);

    const priority: "high" | "medium" | "low" =
      hasMandatoryMatch || normalizedScore >= 45
        ? "high"
        : normalizedScore >= 25
          ? "medium"
          : "low";

    return {
      ...item,
      similarityScore: normalizedScore,
      matchedSkills: Array.from(new Set(matchedSkills)),
      targetJobs,
      priority,
    };
  });

  // Add fallback YouTube search cards for any specific skill gaps not matched by any catalog item
  const coveredLower = new Set(
    scored
      .filter((s) => s.similarityScore >= 18)
      .flatMap((s) => s.matchedSkills.map((m) => m.toLowerCase())),
  );

  for (const gap of effectiveGaps) {
    if (!coveredLower.has(gap.skillName.toLowerCase())) {
      const q = encodeURIComponent(`${gap.skillName} tutorial placement interview`);
      scored.push({
        id: `yt-search-${gap.skillName.toLowerCase().replace(/\s+/g, "-")}`,
        title: `${gap.skillName} — Recommended YouTube Lectures`,
        channel: "YouTube Search",
        topic: gap.skillName,
        tags: [gap.skillName.toLowerCase()],
        description: `Search top-rated YouTube lectures and tutorials to strengthen ${gap.skillName} for upcoming jobs.`,
        difficulty: "intermediate",
        duration: "Videos",
        url: `https://www.youtube.com/results?search_query=${q}`,
        source: "youtube",
        similarityScore: gap.isMandatory ? 68 : 50,
        matchedSkills: [gap.skillName],
        targetJobs: gap.jobTitles,
        priority: gap.isMandatory ? "high" : "medium",
      });
    }
  }

  return scored
    .filter((s) => s.similarityScore >= 15 || s.matchedSkills.length > 0)
    .sort((a, b) => b.similarityScore - a.similarityScore)
    .slice(0, limit);
}
