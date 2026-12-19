"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Loader2, Send, Save, X, FileText } from "lucide-react";
import { toast } from "sonner";

import { createRecruiterJob } from "@/actions/recruiter.actions";
import { parseJobDescription } from "@/lib/jd-parser";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

type Branch = { id: number; name: string };
type Skill = { id: number; name: string; category: string | null };

type SelectedSkill = {
  skillId?: number;
  skillName: string;
  isMandatory: boolean;
  minimumProficiency: number;
};

const ROLE_SKILL_SUGGESTIONS: { match: RegExp; skills: string[] }[] = [
  {
    match: /full\s*stack|mern|mean|web\s*dev/i,
    skills: ["JavaScript", "TypeScript", "React", "Next.js", "Node.js", "SQL", "PostgreSQL", "Git"],
  },
  {
    match: /front\s*end|ui|react|next/i,
    skills: ["HTML", "CSS", "JavaScript", "TypeScript", "React", "Next.js", "Tailwind CSS", "Git"],
  },
  {
    match: /back\s*end|api|server/i,
    skills: ["Node.js", "Python", "Java", "SQL", "PostgreSQL", "REST API", "Docker", "Git"],
  },
  {
    match: /data|analytics|bi\b/i,
    skills: ["Python", "SQL", "PostgreSQL", "Pandas", "NumPy", "Data Structures"],
  },
  {
    match: /ml|machine\s*learning|ai\b|nlp/i,
    skills: ["Python", "Machine Learning", "Scikit-learn", "Pandas", "NumPy", "SQL", "FastAPI"],
  },
  {
    match: /devops|cloud|sre|infra/i,
    skills: ["Linux", "Docker", "Kubernetes", "AWS", "Git", "CI/CD", "SQL"],
  },
  {
    match: /sde|software\s*(dev|eng)|developer|engineer/i,
    skills: ["Data Structures", "Algorithms", "DBMS", "Operating Systems", "SQL", "Git", "Python", "Java"],
  },
  {
    match: /java|spring/i,
    skills: ["Java", "Spring Boot", "SQL", "PostgreSQL", "REST API", "Git"],
  },
  {
    match: /python|django|flask|fastapi/i,
    skills: ["Python", "FastAPI", "Django", "SQL", "PostgreSQL", "REST API", "Docker"],
  },
  {
    match: /database|dba|sql/i,
    skills: ["SQL", "PostgreSQL", "MySQL", "DBMS", "Redis", "Linux"],
  },
  {
    match: /android|mobile|flutter|kotlin/i,
    skills: ["Kotlin", "Java", "REST API", "Git", "SQLite"],
  },
];

export function NewJobForm({
  branches,
  skills,
}: {
  branches: Branch[];
  skills: Skill[];
}) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [ctc, setCtc] = useState("");
  const [deadline, setDeadline] = useState("");
  const [minDeadline, setMinDeadline] = useState("");

  useEffect(() => {
    const nowLocal = new Date();
    nowLocal.setMinutes(nowLocal.getMinutes() - nowLocal.getTimezoneOffset());
    setMinDeadline(nowLocal.toISOString().slice(0, 16));
  }, []);

  const [minCgpa, setMinCgpa] = useState("");
  const [minTenthPct, setMinTenthPct] = useState("");
  const [minTwelfthPct, setMinTwelfthPct] = useState("");
  const [maxBacklogs, setMaxBacklogs] = useState("0");
  const [selectedBranches, setSelectedBranches] = useState<number[]>([]);

  const [selectedSkills, setSelectedSkills] = useState<SelectedSkill[]>([]);
  const [skillQuery, setSkillQuery] = useState("");
  const [rawJd, setRawJd] = useState("");

  function handleAutoFillFromJd() {
    if (rawJd.trim().length < 20) {
      toast.error("Paste a longer job description to auto-fill.");
      return;
    }
    const parsed = parseJobDescription(rawJd, branches, skills);
    let filled = 0;

    if (parsed.title) {
      setTitle(parsed.title);
      filled++;
    }
    if (!description.trim()) {
      setDescription(rawJd.trim());
    }
    if (parsed.ctc) {
      setCtc(parsed.ctc);
      filled++;
    }
    if (parsed.minCgpa) {
      setMinCgpa(parsed.minCgpa);
      filled++;
    }
    if (parsed.minTenthPct) {
      setMinTenthPct(parsed.minTenthPct);
      filled++;
    }
    if (parsed.minTwelfthPct) {
      setMinTwelfthPct(parsed.minTwelfthPct);
      filled++;
    }
    if (parsed.maxBacklogs !== undefined) {
      setMaxBacklogs(parsed.maxBacklogs);
      filled++;
    }
    if (parsed.branchIds.length > 0) {
      setSelectedBranches(parsed.branchIds);
      filled++;
    }
    if (parsed.skills.length > 0) {
      const nextSkills: SelectedSkill[] = parsed.skills.map((s) => {
        const matched = dbSkillByLower.get(s.name.toLowerCase());
        return {
          skillId: matched?.id,
          skillName: matched?.name ?? s.name,
          isMandatory: s.isMandatory,
          minimumProficiency: s.minimumProficiency,
        };
      });
      setSelectedSkills(nextSkills);
      filled++;
    }
    if (parsed.rounds.length > 0) {
      setRounds(parsed.rounds);
      filled++;
    }

    toast.success(`Auto-filled ${filled} field group(s) from job description.`);
  }

  const [rounds, setRounds] = useState<
    { name: string; roundType: string; instructions: string }[]
  >([
    {
      name: "Online Assessment (OA)",
      roundType: "online_test",
      instructions: "DSA + Aptitude + Core CS MCQs",
    },
    {
      name: "Technical Interview",
      roundType: "technical",
      instructions: "Problem solving & DBMS/OS fundamentals",
    },
    {
      name: "HR Interview",
      roundType: "hr",
      instructions: "Culture fit & compensation discussion",
    },
  ]);

  const dbSkillByLower = useMemo(() => {
    const map = new Map<string, Skill>();
    for (const s of skills) map.set(s.name.trim().toLowerCase(), s);
    return map;
  }, [skills]);

  const selectedLowerSet = useMemo(
    () => new Set(selectedSkills.map((s) => s.skillName.trim().toLowerCase())),
    [selectedSkills],
  );

  // Dynamically recommend skills based on typed job title & description
  const recommendedSkills = useMemo(() => {
    const text = `${title} ${description}`.trim();
    if (text.length < 2) return [];

    const suggestions = new Map<string, string>();
    const lowerText = text.toLowerCase();

    // 1. Role-based keyword suggestions
    for (const rule of ROLE_SKILL_SUGGESTIONS) {
      if (rule.match.test(text)) {
        for (const name of rule.skills) {
          suggestions.set(name.toLowerCase(), dbSkillByLower.get(name.toLowerCase())?.name ?? name);
        }
      }
    }

    // 2. Direct mentions of any skill already in the DB
    for (const s of skills) {
      if (s.name.length < 2) continue;
      const escaped = s.name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(`(^|[^a-z0-9+#.])${escaped}([^a-z0-9+#.]|$)`, "i");
      if (regex.test(lowerText)) {
        suggestions.set(s.name.toLowerCase(), s.name);
      }
    }

    return Array.from(suggestions.values())
      .filter((name) => !selectedLowerSet.has(name.toLowerCase()))
      .slice(0, 12);
  }, [title, description, skills, dbSkillByLower, selectedLowerSet]);

  const filteredDbSkills = useMemo(() => {
    const q = skillQuery.trim().toLowerCase();
    return skills
      .filter((s) => !q || s.name.toLowerCase().includes(q))
      .slice(0, 24);
  }, [skills, skillQuery]);

  function toggleBranch(id: number) {
    setSelectedBranches((prev) =>
      prev.includes(id) ? prev.filter((b) => b !== id) : [...prev, id],
    );
  }

  function addSkillByName(rawName: string) {
    const clean = rawName.trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (selectedLowerSet.has(key)) return;

    const matchedDb = dbSkillByLower.get(key);
    setSelectedSkills((prev) => [
      ...prev,
      {
        skillId: matchedDb?.id,
        skillName: matchedDb?.name ?? clean,
        isMandatory: false,
        minimumProficiency: 2,
      },
    ]);
  }

  function toggleDbSkill(s: Skill) {
    const key = s.name.toLowerCase();
    if (selectedLowerSet.has(key)) {
      setSelectedSkills((prev) =>
        prev.filter((x) => x.skillName.toLowerCase() !== key),
      );
    } else {
      addSkillByName(s.name);
    }
  }

  function removeSelectedSkill(skillName: string) {
    setSelectedSkills((prev) =>
      prev.filter((x) => x.skillName.toLowerCase() !== skillName.toLowerCase()),
    );
  }

  async function handleSubmit(submitForApproval: boolean) {
    if (!title.trim() || !deadline) {
      toast.error("Job title and deadline are required.");
      return;
    }
    if (new Date(deadline).getTime() < Date.now()) {
      toast.error("Application deadline must be in the future.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await createRecruiterJob({
        title,
        description,
        ctc,
        deadline,
        minCgpa,
        minTenthPct,
        minTwelfthPct,
        maxBacklogs,
        branchIds: selectedBranches,
        skills: selectedSkills,
        rounds: rounds.filter((r) => r.name.trim()),
        submitForApproval,
      });

      if (res.success) {
        toast.success(
          submitForApproval
            ? "Job posted and sent to TPO for approval!"
            : "Job saved as draft.",
        );
        router.push("/dashboard/recruiter/jobs");
      } else {
        toast.error(res.error || "Failed to create job.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* JD Auto-Fill */}
      <Card className="surface-elevated rounded-2xl">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <FileText className="size-4 text-primary" />
            Quick Fill from Job Description
          </CardTitle>
        </CardHeader>
        <Separator />
        <CardContent className="pt-4 space-y-3">
          <Textarea
            rows={4}
            placeholder="Paste raw JD text here (e.g. Role: SDE I, CTC: 12 LPA, Min CGPA: 7.5, 10th 75%, No backlogs, Required: React, PostgreSQL, Docker, Rounds: OA, Technical, HR)..."
            value={rawJd}
            onChange={(e) => setRawJd(e.target.value)}
            className="text-xs"
          />
          <div className="flex justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!rawJd.trim()}
              onClick={handleAutoFillFromJd}
            >
              Auto-Fill Form
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Job Details</CardTitle>
        </CardHeader>
        <Separator />
        <CardContent className="pt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Job Title *</label>
              <Input
                placeholder="e.g. Full Stack Developer, Backend Engineer"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Annual CTC (INR)</label>
              <Input
                type="number"
                min="0"
                placeholder="e.g. 1200000"
                value={ctc}
                onChange={(e) => setCtc(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">
                Application Deadline *
              </label>
              <Input
                type="datetime-local"
                min={minDeadline}
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium">Job Description</label>
            <Textarea
              placeholder="Role responsibilities, tech stack, location..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Eligibility Criteria &amp; Skills</CardTitle>
        </CardHeader>
        <Separator />
        <CardContent className="pt-5 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Min CGPA</label>
              <Input
                type="number"
                step="0.01"
                min="0"
                max="10"
                placeholder="e.g. 7.5"
                value={minCgpa}
                onChange={(e) => setMinCgpa(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Min 10th %</label>
              <Input
                type="number"
                step="0.01"
                min="0"
                max="100"
                placeholder="e.g. 75"
                value={minTenthPct}
                onChange={(e) => setMinTenthPct(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Min 12th %</label>
              <Input
                type="number"
                step="0.01"
                min="0"
                max="100"
                placeholder="e.g. 75"
                value={minTwelfthPct}
                onChange={(e) => setMinTwelfthPct(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Max Backlogs</label>
              <Input
                type="number"
                min="0"
                value={maxBacklogs}
                onChange={(e) => setMaxBacklogs(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">
              Eligible Branches (leave empty for all branches)
            </label>
            <div className="flex flex-wrap gap-2">
              {branches.map((b) => {
                const active = selectedBranches.includes(b.id);
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => toggleBranch(b.id)}
                    className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    {b.name}
                  </button>
                );
              })}
            </div>
          </div>

          <Separator />

          {/* DYNAMIC SKILL RECOMMENDATIONS */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="text-sm font-medium">
                Required / Recommended Skills
              </label>
              <div className="flex items-center gap-2">
                <Input
                  placeholder="Search or add custom skill..."
                  value={skillQuery}
                  onChange={(e) => setSkillQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && skillQuery.trim()) {
                      e.preventDefault();
                      addSkillByName(skillQuery);
                      setSkillQuery("");
                    }
                  }}
                  className="w-56 text-xs"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!skillQuery.trim()}
                  onClick={() => {
                    addSkillByName(skillQuery);
                    setSkillQuery("");
                  }}
                >
                  <Plus className="size-3.5 mr-1" /> Add
                </Button>
              </div>
            </div>

            {recommendedSkills.length > 0 && (
              <div className="rounded-xl border bg-muted/30 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-muted-foreground">
                    Suggested skills from job title &amp; description
                  </p>
                  <button
                    type="button"
                    onClick={() => recommendedSkills.forEach(addSkillByName)}
                    className="text-xs font-medium text-primary hover:underline cursor-pointer"
                  >
                    Add all ({recommendedSkills.length})
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {recommendedSkills.map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => addSkillByName(name)}
                      className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-background px-2.5 py-1 text-xs font-medium text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                    >
                      <Plus className="size-3" /> {name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {filteredDbSkills.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs text-muted-foreground">
                  Existing skills in database
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {filteredDbSkills.map((s) => {
                    const active = selectedLowerSet.has(s.name.toLowerCase());
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => toggleDbSkill(s)}
                        className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors cursor-pointer ${
                          active
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-background text-muted-foreground hover:bg-muted"
                        }`}
                      >
                        {s.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {selectedSkills.length > 0 && (
              <div className="space-y-2 pt-1">
                <p className="text-xs font-medium text-muted-foreground">
                  Selected skills ({selectedSkills.length})
                </p>
                {selectedSkills.map((sel) => (
                  <div
                    key={sel.skillName}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{sel.skillName}</span>
                      {!sel.skillId && (
                        <Badge variant="outline" className="text-[10px]">
                          New
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-4">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={sel.isMandatory}
                          onChange={(e) =>
                            setSelectedSkills((prev) =>
                              prev.map((x) =>
                                x.skillName === sel.skillName
                                  ? { ...x, isMandatory: e.target.checked }
                                  : x,
                              ),
                            )
                          }
                        />
                        Mandatory
                      </label>
                      <label className="flex items-center gap-1.5">
                        Min Level:
                        <select
                          value={sel.minimumProficiency}
                          onChange={(e) =>
                            setSelectedSkills((prev) =>
                              prev.map((x) =>
                                x.skillName === sel.skillName
                                  ? {
                                      ...x,
                                      minimumProficiency: Number(
                                        e.target.value,
                                      ),
                                    }
                                  : x,
                              ),
                            )
                          }
                          className="rounded border bg-background px-1.5 py-0.5"
                        >
                          {[1, 2, 3, 4, 5].map((n) => (
                            <option key={n} value={n}>
                              {n}
                            </option>
                          ))}
                        </select>
                      </label>
                      <button
                        type="button"
                        onClick={() => removeSelectedSkill(sel.skillName)}
                        className="text-muted-foreground hover:text-destructive cursor-pointer"
                        aria-label={`Remove ${sel.skillName}`}
                      >
                        <X className="size-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Hiring Rounds</CardTitle>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setRounds((prev) => [
                ...prev,
                { name: "", roundType: "technical", instructions: "" },
              ])
            }
          >
            <Plus className="size-4 mr-1" /> Add Round
          </Button>
        </CardHeader>
        <Separator />
        <CardContent className="pt-5 space-y-3">
          {rounds.map((r, idx) => (
            <div
              key={idx}
              className="grid gap-3 sm:grid-cols-12 items-start rounded-lg border p-3"
            >
              <div className="sm:col-span-4 space-y-1">
                <label className="text-xs font-medium">
                  Round {idx + 1} Name
                </label>
                <Input
                  value={r.name}
                  onChange={(e) =>
                    setRounds((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, name: e.target.value } : item,
                      ),
                    )
                  }
                />
              </div>
              <div className="sm:col-span-3 space-y-1">
                <label className="text-xs font-medium">Type</label>
                <select
                  value={r.roundType}
                  onChange={(e) =>
                    setRounds((prev) =>
                      prev.map((item, i) =>
                        i === idx
                          ? { ...item, roundType: e.target.value }
                          : item,
                      ),
                    )
                  }
                  className="h-8 w-full rounded-lg border border-input bg-background px-2 text-sm"
                >
                  <option value="online_test">Online Assessment (OA)</option>
                  <option value="technical">Technical</option>
                  <option value="hr">HR</option>
                  <option value="group_discussion">Group Discussion</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="sm:col-span-4 space-y-1">
                <label className="text-xs font-medium">Instructions</label>
                <Input
                  value={r.instructions}
                  onChange={(e) =>
                    setRounds((prev) =>
                      prev.map((item, i) =>
                        i === idx
                          ? { ...item, instructions: e.target.value }
                          : item,
                      ),
                    )
                  }
                />
              </div>
              <div className="sm:col-span-1 pt-5 flex justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() =>
                    setRounds((prev) => prev.filter((_, i) => i !== idx))
                  }
                >
                  <Trash2 className="size-4 text-destructive" />
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="flex justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          disabled={submitting}
          onClick={() => handleSubmit(false)}
          className="gap-2"
        >
          <Save className="size-4" /> Save as Draft
        </Button>
        <Button
          type="button"
          disabled={submitting}
          onClick={() => handleSubmit(true)}
          className="gap-2"
        >
          {submitting ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Send className="size-4" />
          )}
          Submit for TPO Approval
        </Button>
      </div>
    </div>
  );
}
