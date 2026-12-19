"use client";

import { useState } from "react";
import { Plus, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { submitInterviewExperienceAction } from "@/actions/experience.actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

type Company = { id: number; name: string };

export function ExperienceForm({ companies }: { companies: Company[] }) {
  const [companyId, setCompanyId] = useState(
    companies[0] ? String(companies[0].id) : "",
  );
  const [roleTitle, setRoleTitle] = useState("");
  const [roundType, setRoundType] = useState<
    "online_test" | "technical" | "hr" | "group_discussion" | "other"
  >("technical");
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">(
    "medium",
  );
  const [questions, setQuestions] = useState("");
  const [tips, setTips] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!companyId || !roleTitle.trim() || !questions.trim()) {
      toast.error("Company, role title, and questions are required.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await submitInterviewExperienceAction({
        companyId: Number(companyId),
        roleTitle,
        roundType,
        difficulty,
        questions,
        tips,
      });
      if (res.success) {
        toast.success("Interview questions shared!");
        setRoleTitle("");
        setQuestions("");
        setTips("");
      } else {
        toast.error(res.error || "Could not submit.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="surface-elevated rounded-2xl">
      <CardHeader>
        <CardTitle className="text-lg">Share Interview Questions</CardTitle>
        <CardDescription>
          Help future batches prepare by logging real OA, Technical, or HR
          questions you encountered.
        </CardDescription>
      </CardHeader>
      <Separator />
      <CardContent className="pt-5">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <select
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value)}
              className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm"
            >
              <option value="">Select Company *</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <Input
              placeholder="Role (e.g. SDE I) *"
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
            />

            <select
              value={roundType}
              onChange={(e) =>
                setRoundType(
                  e.target.value as
                    | "online_test"
                    | "technical"
                    | "hr"
                    | "group_discussion"
                    | "other",
                )
              }
              className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm"
            >
              <option value="online_test">Online Assessment (OA)</option>
              <option value="technical">Technical Interview</option>
              <option value="hr">HR Interview</option>
              <option value="group_discussion">Group Discussion</option>
              <option value="other">Other</option>
            </select>

            <select
              value={difficulty}
              onChange={(e) =>
                setDifficulty(e.target.value as "easy" | "medium" | "hard")
              }
              className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm"
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>

          <Textarea
            rows={4}
            placeholder="Questions asked (one per line) *"
            value={questions}
            onChange={(e) => setQuestions(e.target.value)}
          />

          <Input
            placeholder="Optional tips (time management, topics to revise...)"
            value={tips}
            onChange={(e) => setTips(e.target.value)}
          />

          <div className="flex justify-end">
            <Button type="submit" disabled={submitting} className="gap-1.5">
              {submitting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Plus className="size-4" />
              )}
              Post to Question Bank
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
