"use client";

import { useState } from "react";
import { Plus, Trash2, Code2, FolderGit2, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";

import {
  addManualStudentSkill,
  removeStudentSkill,
  addStudentProject,
  deleteStudentProject,
} from "@/actions/profile.actions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";

type StudentSkillItem = {
  skillId: number;
  skillName: string;
  proficiency: number;
  source: string;
};

type ProjectItem = {
  id: number;
  title: string;
  description: string | null;
  skills: string[];
};

type MasterSkill = {
  id: number;
  name: string;
  category: string | null;
};

export function SkillsProjectsCard({
  studentSkills,
  projects,
  masterSkills,
}: {
  studentSkills: StudentSkillItem[];
  projects: ProjectItem[];
  masterSkills: MasterSkill[];
}) {
  const [skillName, setSkillName] = useState("");
  const [proficiency, setProficiency] = useState("3");
  const [addingSkill, setAddingSkill] = useState(false);

  const [projTitle, setProjTitle] = useState("");
  const [projDesc, setProjDesc] = useState("");
  const [projSkillIds, setProjSkillIds] = useState<number[]>([]);
  const [addingProj, setAddingProj] = useState(false);

  async function handleAddSkill(e: React.FormEvent) {
    e.preventDefault();
    if (!skillName.trim()) return;
    setAddingSkill(true);
    try {
      const res = await addManualStudentSkill({
        skillName,
        proficiency: Number(proficiency),
      });
      if (res.success) {
        toast.success(`Saved skill "${skillName.trim()}"`);
        setSkillName("");
      } else {
        toast.error(res.error || "Could not add skill.");
      }
    } finally {
      setAddingSkill(false);
    }
  }

  async function handleRemoveSkill(skillId: number) {
    const res = await removeStudentSkill(skillId);
    if (res.success) toast.success("Skill removed.");
    else toast.error(res.error || "Failed to remove skill.");
  }

  async function handleAddProject(e: React.FormEvent) {
    e.preventDefault();
    if (!projTitle.trim()) return;
    setAddingProj(true);
    try {
      const res = await addStudentProject({
        title: projTitle,
        description: projDesc,
        skillIds: projSkillIds,
      });
      if (res.success) {
        toast.success("Project added!");
        setProjTitle("");
        setProjDesc("");
        setProjSkillIds([]);
      } else {
        toast.error(res.error || "Failed to add project.");
      }
    } finally {
      setAddingProj(false);
    }
  }

  async function handleDeleteProject(projectId: number) {
    const res = await deleteStudentProject(projectId);
    if (res.success) toast.success("Project deleted.");
    else toast.error(res.error || "Failed to delete project.");
  }

  return (
    <div className="space-y-6">
      {/* SKILLS */}
      <Card className="surface-elevated rounded-2xl">
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle className="text-xl font-bold flex items-center gap-2">
                <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Code2 className="size-4.5" />
                </span>
                Skills Portfolio
              </CardTitle>
              <CardDescription className="mt-1">
                Imported from Resume OCR or added manually. Powers eligibility
                checks and prep recommendations.
              </CardDescription>
            </div>
            <Badge variant="secondary" className="rounded-full px-3">
              {studentSkills.length} Total
            </Badge>
          </div>
        </CardHeader>
        <Separator />
        <CardContent className="pt-6 space-y-5">
          <form
            onSubmit={handleAddSkill}
            className="flex flex-col sm:flex-row gap-3 rounded-xl border bg-muted/25 p-3"
          >
            <Input
              placeholder="Add skill (e.g. React, PostgreSQL, Python)..."
              value={skillName}
              onChange={(e) => setSkillName(e.target.value)}
              list="master-skills-list"
              disabled={addingSkill}
              className="flex-1 bg-background"
            />
            <datalist id="master-skills-list">
              {masterSkills.map((s) => (
                <option key={s.id} value={s.name} />
              ))}
            </datalist>

            <Select
              value={proficiency}
              onValueChange={(v) => v && setProficiency(v)}
            >
              <SelectTrigger className="w-full sm:w-44 bg-background">
                <SelectValue placeholder="Proficiency" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">1 — Beginner</SelectItem>
                <SelectItem value="2">2 — Elementary</SelectItem>
                <SelectItem value="3">3 — Intermediate</SelectItem>
                <SelectItem value="4">4 — Advanced</SelectItem>
                <SelectItem value="5">5 — Expert</SelectItem>
              </SelectContent>
            </Select>

            <Button type="submit" disabled={addingSkill || !skillName.trim()}>
              {addingSkill ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <>
                  <Plus className="size-4 mr-1" /> Add
                </>
              )}
            </Button>
          </form>

          {studentSkills.length > 0 ? (
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {studentSkills.map((s) => (
                <div
                  key={s.skillId}
                  className="group flex items-center justify-between gap-2 rounded-xl border bg-card px-3.5 py-2.5 transition-colors hover:border-primary/40"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-sm truncate">
                        {s.skillName}
                      </span>
                      <Badge
                        variant={s.source === "ocr" ? "default" : "secondary"}
                        className="text-[9px] px-1.5 py-0 uppercase h-4"
                      >
                        {s.source === "ocr" && <Sparkles className="size-2.5 mr-0.5" />}
                        {s.source}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((dot) => (
                        <span
                          key={dot}
                          className={`h-1.5 w-4 rounded-full ${
                            dot <= s.proficiency ? "bg-primary" : "bg-muted"
                          }`}
                        />
                      ))}
                      <span className="text-[10px] text-muted-foreground ml-1">
                        {s.proficiency}/5
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveSkill(s.skillId)}
                    className="text-muted-foreground/60 hover:text-destructive transition-colors p-1 rounded-md hover:bg-destructive/10"
                    title="Remove skill"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
              No skills added yet. Use the Resume OCR tab to auto-import or add
              skills above.
            </div>
          )}
        </CardContent>
      </Card>

      {/* PROJECTS */}
      <Card className="surface-elevated rounded-2xl">
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle className="text-xl font-bold flex items-center gap-2">
                <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <FolderGit2 className="size-4.5" />
                </span>
                Project Portfolio
              </CardTitle>
              <CardDescription className="mt-1">
                Projects extracted from your resume OCR or added manually, linked
                with project skills.
              </CardDescription>
            </div>
            <Badge variant="secondary" className="rounded-full px-3">
              {projects.length} Total
            </Badge>
          </div>
        </CardHeader>
        <Separator />
        <CardContent className="pt-6 space-y-6">
          <form
            onSubmit={handleAddProject}
            className="space-y-3 rounded-xl border bg-muted/25 p-4"
          >
            <Input
              placeholder="Project Title (e.g. StudyStack — Educational Platform)"
              value={projTitle}
              onChange={(e) => setProjTitle(e.target.value)}
              disabled={addingProj}
              className="bg-background"
            />
            <Textarea
              placeholder="Highlights, architecture, metrics & impact..."
              value={projDesc}
              onChange={(e) => setProjDesc(e.target.value)}
              disabled={addingProj}
              className="bg-background"
            />
            {studentSkills.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-muted-foreground">
                  Tag skills used:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {studentSkills.map((s) => {
                    const selected = projSkillIds.includes(s.skillId);
                    return (
                      <button
                        key={s.skillId}
                        type="button"
                        onClick={() =>
                          setProjSkillIds((prev) =>
                            selected
                              ? prev.filter((id) => id !== s.skillId)
                              : [...prev, s.skillId],
                          )
                        }
                        className={`rounded-full px-2.5 py-0.5 text-xs border transition-colors cursor-pointer ${
                          selected
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-background text-muted-foreground hover:bg-muted"
                        }`}
                      >
                        {s.skillName}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={addingProj || !projTitle.trim()}
              >
                {addingProj ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <>
                    <Plus className="size-4 mr-1" /> Add Project
                  </>
                )}
              </Button>
            </div>
          </form>

          {projects.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {projects.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl border bg-card p-5 flex flex-col justify-between gap-3 transition-colors hover:border-primary/40"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <h4 className="font-bold text-sm leading-snug">
                        {p.title}
                      </h4>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => handleDeleteProject(p.id)}
                        className="text-muted-foreground hover:text-destructive shrink-0"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                    {p.description && (
                      <p className="text-xs text-muted-foreground whitespace-pre-line leading-relaxed">
                        {p.description}
                      </p>
                    )}
                  </div>
                  {p.skills.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-2 border-t border-border/60">
                      {p.skills.map((sk) => (
                        <Badge
                          key={sk}
                          variant="secondary"
                          className="text-[10px] px-2 py-0"
                        >
                          {sk}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
              No projects yet. Import them automatically from your Resume OCR or
              add one above.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
