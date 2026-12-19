"use client";

import { useState } from "react";
import { Save, Loader2, Shield } from "lucide-react";
import { toast } from "sonner";

import { updatePlacementPolicyAction } from "@/actions/admin.actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export function PolicyEditorCard({
  policyName,
  initialMultiplier,
  initialMaxOffers,
  initialAllowSame,
}: {
  policyName: string;
  initialMultiplier: number;
  initialMaxOffers: number;
  initialAllowSame: boolean;
}) {
  const [multiplier, setMultiplier] = useState(String(initialMultiplier));
  const [maxOffers, setMaxOffers] = useState(String(initialMaxOffers));
  const [allowSame, setAllowSame] = useState(initialAllowSame);
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    setSaving(true);
    try {
      const res = await updatePlacementPolicyAction({
        minCtcMultiplier: Number(multiplier),
        maxAcceptedOffers: Number(maxOffers),
        allowSameCtcUpgrade: allowSame,
      });
      if (res.success) {
        toast.success("Placement policy updated!");
      } else {
        toast.error(res.error || "Could not update policy.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="surface-elevated rounded-2xl">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Shield className="size-4 text-primary" />
          Placement Policy ({policyName})
        </CardTitle>
        <CardDescription>
          Controls upgrade eligibility rules dynamically from PostgreSQL (applies
          instantly across Student job matching &amp; Apply checks).
        </CardDescription>
      </CardHeader>
      <Separator />
      <CardContent className="pt-5 flex flex-col lg:flex-row lg:items-end gap-4">
        <div className="space-y-1.5 flex-1">
          <label className="text-xs font-medium">
            Min CTC Multiplier (e.g. 1.0 = same+, 1.5 = 1.5× current CTC)
          </label>
          <Input
            type="number"
            step="0.1"
            min="1"
            max="10"
            value={multiplier}
            onChange={(e) => setMultiplier(e.target.value)}
          />
        </div>
        <div className="space-y-1.5 flex-1">
          <label className="text-xs font-medium">Max Accepted Offers</label>
          <Input
            type="number"
            min="1"
            max="10"
            value={maxOffers}
            onChange={(e) => setMaxOffers(e.target.value)}
          />
        </div>
        <label className="flex items-center gap-2 text-xs font-medium pb-2 cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={allowSame}
            onChange={(e) => setAllowSame(e.target.checked)}
          />
          Allow equal CTC (≥ instead of &gt;)
        </label>
        <Button onClick={handleSave} disabled={saving} className="gap-1.5 shrink-0">
          {saving ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Save className="size-4" />
          )}
          Save Policy
        </Button>
      </CardContent>
    </Card>
  );
}
