"use client";

import { useState } from "react";
import { Check, X, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { reviewJobPosting } from "@/actions/admin.actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function JobApprovalActions({
  jobId,
  currentStatus,
}: {
  jobId: number;
  currentStatus: string;
}) {
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState<"approved" | "rejected" | null>(null);

  async function handleReview(decision: "approved" | "rejected") {
    if (decision === "rejected" && !reason.trim()) {
      toast.error("Please provide a reason when rejecting a job.");
      return;
    }

    setLoading(decision);
    try {
      const res = await reviewJobPosting({
        jobId,
        decision,
        comments: reason.trim() || undefined,
      });

      if (res.success) {
        toast.success(
          decision === "approved"
            ? "Job approved & published to students!"
            : "Job rejected.",
        );
        setReason("");
      } else {
        toast.error(res.error || "Action failed.");
      }
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
      <Input
        placeholder="Comments / Rejection reason (if rejecting)"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        className="sm:w-72 text-xs"
        disabled={loading !== null}
      />
      {currentStatus !== "published" && (
        <Button
          size="sm"
          onClick={() => handleReview("approved")}
          disabled={loading !== null}
          className="gap-1.5"
        >
          {loading === "approved" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Check className="h-3.5 w-3.5" />
          )}
          Approve & Publish
        </Button>
      )}
      {currentStatus !== "rejected" && (
        <Button
          size="sm"
          variant="destructive"
          onClick={() => handleReview("rejected")}
          disabled={loading !== null}
          className="gap-1.5"
        >
          {loading === "rejected" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <X className="h-3.5 w-3.5" />
          )}
          Reject
        </Button>
      )}
    </div>
  );
}
