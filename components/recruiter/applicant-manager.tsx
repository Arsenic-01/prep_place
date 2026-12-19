"use client";

import { useEffect, useState } from "react";
import { Award, CheckCircle2, Loader2, Calendar } from "lucide-react";
import { toast } from "sonner";

import {
  updateApplicantProgress,
  issueOfferToApplicant,
} from "@/actions/recruiter.actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

type Applicant = {
  id: number;
  jobId: number;
  status: string;
  appliedAt: Date;
  jobTitle: string;
  studentId: number;
  studentName: string;
  studentEmail: string;
  branchName: string;
  cgpa: string | null;
  tenthPct: string | null;
  twelfthPct: string | null;
  backlogs: number;
  skills: { studentId: number; skillName: string; proficiency: number }[];
  jobRounds: {
    id: number;
    roundNumber: number;
    name: string;
    roundType: string;
  }[];
  interviews: {
    id: number;
    interviewRoundId: number;
    status: string;
    result: string;
    score: string | null;
    feedback: string | null;
    scheduledAt: Date | null;
  }[];
  offers: { id: number; annualCtc: string; status: string }[];
};

export function ApplicantRowCard({ app }: { app: Applicant }) {
  const [selectedStatus, setSelectedStatus] = useState(app.status);
  const [selectedRoundId, setSelectedRoundId] = useState<string>(
    app.jobRounds[0] ? String(app.jobRounds[0].id) : "",
  );
  const [roundResult, setRoundResult] = useState<
    "pending" | "pass" | "fail" | "on_hold" | "no_show"
  >("pending");
  const [roundStatus, setRoundStatus] = useState<
    "scheduled" | "completed" | "cancelled" | "rescheduled"
  >("scheduled");
  const [scheduledAt, setScheduledAt] = useState("");
  const [meetingUrl, setMeetingUrl] = useState("");
  const [score, setScore] = useState("");
  const [feedback, setFeedback] = useState("");
  const [saving, setSaving] = useState(false);

  const [offerCtc, setOfferCtc] = useState("");
  const [issuingOffer, setIssuingOffer] = useState(false);
  const [minDateTime, setMinDateTime] = useState("");

  useEffect(() => {
    const nowLocal = new Date();
    nowLocal.setMinutes(nowLocal.getMinutes() - nowLocal.getTimezoneOffset());
    setMinDateTime(nowLocal.toISOString().slice(0, 16));
  }, []);

  async function handleUpdateProgress() {
    if (
      scheduledAt &&
      (roundStatus === "scheduled" || roundStatus === "rescheduled") &&
      new Date(scheduledAt).getTime() < Date.now()
    ) {
      toast.error("Interview date and time must be in the future.");
      return;
    }
    if (score !== "") {
      const numScore = Number(score);
      if (Number.isNaN(numScore) || numScore < 0 || numScore > 100) {
        toast.error("Score must be between 0 and 100.");
        return;
      }
    }
    if (meetingUrl.trim()) {
      try {
        new URL(meetingUrl.trim());
      } catch {
        toast.error("Enter a valid meeting URL (including https://).");
        return;
      }
    }

    setSaving(true);
    try {
      const res = await updateApplicantProgress({
        applicationId: app.id,
        newStatus: selectedStatus,
        roundId: selectedRoundId ? Number(selectedRoundId) : undefined,
        roundResult,
        roundStatus,
        scheduledAt: scheduledAt || undefined,
        meetingUrl: meetingUrl.trim() || undefined,
        score: score || undefined,
        feedback: feedback || undefined,
      });

      if (res.success) {
        toast.success(`Updated progress for ${app.studentName}`);
      } else {
        toast.error(res.error || "Update failed.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleIssueOffer() {
    const ctcNum = Number(offerCtc);
    if (!offerCtc || Number.isNaN(ctcNum) || ctcNum <= 0) {
      toast.error("Enter a valid positive Annual CTC to issue an offer.");
      return;
    }
    setIssuingOffer(true);
    try {
      const res = await issueOfferToApplicant({
        applicationId: app.id,
        annualCtc: offerCtc,
      });
      if (res.success) {
        toast.success(`Offer issued to ${app.studentName}!`);
        setSelectedStatus("offered");
        setOfferCtc("");
      } else {
        toast.error(res.error || "Failed to issue offer.");
      }
    } finally {
      setIssuingOffer(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <CardTitle className="text-lg">{app.studentName}</CardTitle>
            <p className="text-xs text-muted-foreground">
              {app.studentEmail} · {app.branchName} · Applied for{" "}
              <span className="font-medium text-foreground">
                {app.jobTitle}
              </span>
            </p>
          </div>
          <Badge variant="secondary" className="w-fit capitalize">
            {app.status.replaceAll("_", " ")}
          </Badge>
        </div>
      </CardHeader>

      <Separator />

      <CardContent className="pt-4 space-y-4">
        <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
          <span>
            CGPA:{" "}
            <strong className="text-foreground">{app.cgpa ?? "N/A"}</strong>
          </span>
          <span>
            10th:{" "}
            <strong className="text-foreground">
              {app.tenthPct ? `${app.tenthPct}%` : "N/A"}
            </strong>
          </span>
          <span>
            12th:{" "}
            <strong className="text-foreground">
              {app.twelfthPct ? `${app.twelfthPct}%` : "N/A"}
            </strong>
          </span>
          <span>
            Backlogs: <strong className="text-foreground">{app.backlogs}</strong>
          </span>
        </div>

        {app.skills.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {app.skills.map((s) => (
              <Badge key={s.skillName} variant="outline" className="text-[11px]">
                {s.skillName} (L{s.proficiency})
              </Badge>
            ))}
          </div>
        )}

        {/* EXISTING ROUNDS SUMMARY */}
        {app.interviews.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {app.interviews.map((iv) => {
              const r = app.jobRounds.find((jr) => jr.id === iv.interviewRoundId);
              return (
                <div
                  key={iv.id}
                  className="rounded-md border px-2.5 py-1 text-xs flex items-center gap-1.5"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                  <span>
                    R{r?.roundNumber ?? "?"} {r?.name}:{" "}
                    <strong className="capitalize">{iv.result}</strong>
                    {iv.score ? ` (${iv.score})` : ""}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* UPDATE ROUND / APPLICATION STATUS */}
        <div className="rounded-lg border bg-muted/20 p-4 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5" /> Update Round & Application
            Status
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="h-8 rounded-lg border border-input bg-background px-2 text-xs"
            >
              <option value="submitted">Submitted</option>
              <option value="under_review">Under Review</option>
              <option value="shortlisted">Shortlisted</option>
              <option value="assessment">Assessment (OA)</option>
              <option value="interviewing">Interviewing</option>
              <option value="offered">Offered</option>
              <option value="hired">Hired</option>
              <option value="rejected">Rejected</option>
              <option value="withdrawn">Withdrawn</option>
            </select>

            {app.jobRounds.length > 0 && (
              <select
                value={selectedRoundId}
                onChange={(e) => setSelectedRoundId(e.target.value)}
                className="h-8 rounded-lg border border-input bg-background px-2 text-xs"
              >
                {app.jobRounds.map((r) => (
                  <option key={r.id} value={r.id}>
                    Round {r.roundNumber}: {r.name}
                  </option>
                ))}
              </select>
            )}

            <select
              value={roundStatus}
              onChange={(e) =>
                setRoundStatus(
                  e.target.value as
                    | "scheduled"
                    | "completed"
                    | "cancelled"
                    | "rescheduled",
                )
              }
              className="h-8 rounded-lg border border-input bg-background px-2 text-xs"
            >
              <option value="scheduled">Round Scheduled</option>
              <option value="rescheduled">Round Rescheduled</option>
              <option value="completed">Round Completed</option>
              <option value="cancelled">Round Cancelled</option>
            </select>

            <select
              value={roundResult}
              onChange={(e) =>
                setRoundResult(
                  e.target.value as
                    | "pending"
                    | "pass"
                    | "fail"
                    | "on_hold"
                    | "no_show",
                )
              }
              className="h-8 rounded-lg border border-input bg-background px-2 text-xs"
            >
              <option value="pending">Result: Pending</option>
              <option value="pass">Result: Pass</option>
              <option value="fail">Result: Fail</option>
              <option value="on_hold">Result: On Hold</option>
              <option value="no_show">Result: No Show</option>
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Input
              type="datetime-local"
              min={
                roundStatus === "scheduled" || roundStatus === "rescheduled"
                  ? minDateTime
                  : undefined
              }
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              className="text-xs"
            />
            <Input
              type="url"
              placeholder="Meeting URL (https://...)"
              value={meetingUrl}
              onChange={(e) => setMeetingUrl(e.target.value)}
              className="text-xs"
            />
            <Input
              type="number"
              step="0.01"
              min="0"
              max="100"
              placeholder="Score (0–100)"
              value={score}
              onChange={(e) => setScore(e.target.value)}
              className="text-xs"
            />
            <Input
              placeholder="Feedback / Note"
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              className="text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min="1"
                placeholder="Offer CTC (INR)"
                value={offerCtc}
                onChange={(e) => setOfferCtc(e.target.value)}
                className="w-40 text-xs"
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={issuingOffer}
                onClick={handleIssueOffer}
                className="gap-1.5"
              >
                {issuingOffer ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Award className="h-3.5 w-3.5" />
                )}
                Issue Offer
              </Button>
            </div>

            <Button
              type="button"
              size="sm"
              disabled={saving}
              onClick={handleUpdateProgress}
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />
              ) : null}
              Save Progress
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
