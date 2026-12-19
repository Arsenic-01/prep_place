"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  createBranchBySuperAdmin,
  createSkillBySuperAdmin,
  deleteBranchBySuperAdmin,
  deleteDriveBySuperAdmin,
  deleteExperienceBySuperAdmin,
  deleteSkillBySuperAdmin,
  getSuperAdminMasterData,
} from "@/actions/superadmin.actions";
import { queryKeys } from "@/lib/query-keys";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export function MasterDataCrudClient({
  branches: initialBranches,
  skills: initialSkills,
  drives: initialDrives,
  experiences: initialExperiences,
}: {
  branches: { id: number; name: string }[];
  skills: { id: number; name: string; category: string | null }[];
  drives: {
    id: number;
    title: string;
    companyName: string;
    driveDate: Date;
    driveMode: string;
    status: string;
  }[];
  experiences: {
    id: number;
    companyName: string;
    roleTitle: string;
    roundType: string;
    difficulty: string;
    questions: string;
  }[];
}) {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: queryKeys.superAdmin.masterData(),
    queryFn: () => getSuperAdminMasterData(),
    initialData: {
      branches: initialBranches,
      skills: initialSkills,
      drives: initialDrives,
      experiences: initialExperiences,
    },
  });
  const { branches, skills, drives, experiences } = data;
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.superAdmin.all });

  const [branchName, setBranchName] = useState("");
  const [skillName, setSkillName] = useState("");
  const [skillCat, setSkillCat] = useState("Technical");

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Branches */}
      <Card className="surface-elevated rounded-2xl">
        <CardHeader>
          <CardTitle className="text-base">
            Branches ({branches.length})
          </CardTitle>
        </CardHeader>
        <Separator />
        <CardContent className="pt-4 space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const r = await createBranchBySuperAdmin(branchName);
              if (r.success) {
                toast.success("Branch added.");
                setBranchName("");
                await invalidate();
              } else toast.error(r.error);
            }}
            className="flex gap-2"
          >
            <Input
              placeholder="New branch name..."
              value={branchName}
              onChange={(e) => setBranchName(e.target.value)}
            />
            <Button type="submit" size="sm">
              <Plus className="size-4 mr-1" /> Add
            </Button>
          </form>
          <div className="flex flex-wrap gap-2">
            {branches.map((b) => (
              <div
                key={b.id}
                className="flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs"
              >
                <span>{b.name}</span>
                <button
                  type="button"
                  onClick={async () => {
                    const r = await deleteBranchBySuperAdmin(b.id);
                    if (r.success) {
                      toast.success("Branch deleted.");
                      await invalidate();
                    } else toast.error(r.error);
                  }}
                  className="text-muted-foreground hover:text-destructive cursor-pointer"
                >
                  <Trash2 className="size-3" />
                </button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Skills */}
      <Card className="surface-elevated rounded-2xl">
        <CardHeader>
          <CardTitle className="text-base">Skills ({skills.length})</CardTitle>
        </CardHeader>
        <Separator />
        <CardContent className="pt-4 space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const r = await createSkillBySuperAdmin(skillName, skillCat);
              if (r.success) {
                toast.success("Skill added.");
                setSkillName("");
                await invalidate();
              } else toast.error(r.error);
            }}
            className="flex gap-2"
          >
            <Input
              placeholder="Skill name..."
              value={skillName}
              onChange={(e) => setSkillName(e.target.value)}
              className="flex-1"
            />
            <Input
              placeholder="Category"
              value={skillCat}
              onChange={(e) => setSkillCat(e.target.value)}
              className="w-32"
            />
            <Button type="submit" size="sm">
              <Plus className="size-4" />
            </Button>
          </form>
          <div className="flex flex-wrap gap-1.5 max-h-56 overflow-y-auto">
            {skills.map((s) => (
              <div
                key={s.id}
                className="flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs"
              >
                <span>{s.name}</span>
                <button
                  type="button"
                  onClick={async () => {
                    const r = await deleteSkillBySuperAdmin(s.id);
                    if (r.success) {
                      toast.success("Skill deleted.");
                      await invalidate();
                    } else toast.error(r.error);
                  }}
                  className="text-muted-foreground hover:text-destructive cursor-pointer"
                >
                  <Trash2 className="size-3" />
                </button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Drives */}
      <Card className="surface-elevated rounded-2xl">
        <CardHeader>
          <CardTitle className="text-base">
            Placement Drives ({drives.length})
          </CardTitle>
        </CardHeader>
        <Separator />
        <CardContent className="pt-4 space-y-2">
          {drives.length === 0 ? (
            <p className="text-xs text-muted-foreground">No drives scheduled.</p>
          ) : (
            drives.map((d) => (
              <div
                key={d.id}
                className="rounded-lg border p-3 flex items-center justify-between gap-2 text-xs"
              >
                <div>
                  <p className="font-semibold">{d.title}</p>
                  <p className="text-muted-foreground">
                    {d.companyName} · {new Date(d.driveDate).toLocaleDateString()} ·{" "}
                    {d.driveMode}
                  </p>
                </div>
                <Button
                  size="icon-xs"
                  variant="destructive"
                  onClick={async () => {
                    const r = await deleteDriveBySuperAdmin(d.id);
                    if (r.success) {
                      toast.success("Drive deleted.");
                      await invalidate();
                    } else toast.error(r.error);
                  }}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Interview Experiences Moderation */}
      <Card className="surface-elevated rounded-2xl">
        <CardHeader>
          <CardTitle className="text-base">
            Question Bank Moderation ({experiences.length})
          </CardTitle>
        </CardHeader>
        <Separator />
        <CardContent className="pt-4 space-y-2">
          {experiences.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No question bank entries yet.
            </p>
          ) : (
            experiences.map((exp) => (
              <div
                key={exp.id}
                className="rounded-lg border p-3 flex items-start justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold truncate">
                    {exp.companyName} — {exp.roleTitle}
                  </p>
                  <div className="flex gap-1 mt-1">
                    <Badge variant="outline" className="text-[10px]">
                      {exp.roundType}
                    </Badge>
                    <Badge variant="secondary" className="text-[10px]">
                      {exp.difficulty}
                    </Badge>
                  </div>
                </div>
                <Button
                  size="icon-xs"
                  variant="destructive"
                  onClick={async () => {
                    const r = await deleteExperienceBySuperAdmin(exp.id);
                    if (r.success) {
                      toast.success("Entry deleted.");
                      await invalidate();
                    } else toast.error(r.error);
                  }}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
