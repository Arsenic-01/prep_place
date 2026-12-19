"use client";

import { useState } from "react";
import { Check, X, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { respondToOffer } from "@/actions/jobs.actions";
import { Button } from "@/components/ui/button";

export function OfferResponseButtons({ offerId }: { offerId: number }) {
  const [loading, setLoading] = useState<"accepted" | "declined" | null>(null);

  async function handleRespond(decision: "accepted" | "declined") {
    setLoading(decision);
    try {
      const res = await respondToOffer(offerId, decision);
      if (res.success) {
        toast.success(`Offer ${decision}!`);
      } else {
        toast.error(res.error || "Failed to update offer.");
      }
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="flex gap-2">
      <Button
        size="sm"
        onClick={() => handleRespond("accepted")}
        disabled={loading !== null}
        className="gap-1.5"
      >
        {loading === "accepted" ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Check className="h-3.5 w-3.5" />
        )}
        Accept Offer
      </Button>
      <Button
        size="sm"
        variant="outline"
        onClick={() => handleRespond("declined")}
        disabled={loading !== null}
        className="gap-1.5 text-destructive hover:text-destructive"
      >
        {loading === "declined" ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <X className="h-3.5 w-3.5" />
        )}
        Decline
      </Button>
    </div>
  );
}
