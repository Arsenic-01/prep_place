"use client";

import { useState } from "react";
import { Loader2, Send } from "lucide-react";
import { toast } from "sonner";

import { submitJobForApproval } from "@/actions/recruiter.actions";
import { Button } from "@/components/ui/button";

export function SubmitApprovalButton({ jobId }: { jobId: number }) {
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    setLoading(true);
    try {
      const res = await submitJobForApproval(jobId);
      if (res.success) toast.success("Submitted to TPO for approval!");
      else toast.error(res.error || "Failed to submit.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button size="sm" onClick={handleSubmit} disabled={loading} className="gap-1.5">
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <Send className="h-3.5 w-3.5" />
      )}
      Submit for TPO Approval
    </Button>
  );
}
