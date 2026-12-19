"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { toast } from "sonner";

import { applyToJob } from "@/actions/jobs.actions";
import { Button } from "@/components/ui/button";

export function ApplyJobButton({
  jobId,
  isEligible,
  isExpired,
  alreadyApplied,
}: {
  jobId: number;
  isEligible: boolean;
  isExpired: boolean;
  alreadyApplied: boolean;
}) {
  const [loading, setLoading] = useState(false);

  if (alreadyApplied) {
    return (
      <Button disabled variant="secondary" className="gap-2">
        <CheckCircle2 className="h-4 w-4 text-green-600" />
        Already Applied
      </Button>
    );
  }

  if (isExpired) {
    return (
      <Button disabled variant="outline">
        Deadline Passed
      </Button>
    );
  }

  async function handleApply() {
    setLoading(true);
    try {
      const res = await applyToJob(jobId);
      if (res.success) {
        toast.success("Application submitted successfully!");
      } else {
        toast.error(res.error || "Could not submit application.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button
      onClick={handleApply}
      disabled={!isEligible || loading}
      className="gap-2"
    >
      {loading ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" /> Applying...
        </>
      ) : (
        <>
          <Send className="h-4 w-4" />
          {isEligible ? "Apply Now" : "Not Eligible"}
        </>
      )}
    </Button>
  );
}
