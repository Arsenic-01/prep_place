import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { placementPolicy } from "@/utils/drizzle/schema";
import type { PlacementPolicyConfig } from "@/lib/eligibility";
import { CACHE_TAGS, invalidateTags } from "@/lib/cache-tags";

export const DEFAULT_POLICY: PlacementPolicyConfig = {
  minCtcMultiplier: 1.0,
  maxAcceptedOffers: 2,
  allowSameCtcUpgrade: true,
};

export function invalidatePolicyCache() {
  invalidateTags(CACHE_TAGS.policy);
}

async function fetchActivePolicyFromDb() {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.policy);

  const rows = await db
    .select()
    .from(placementPolicy)
    .where(eq(placementPolicy.isActive, true))
    .limit(1);

  if (rows[0]) {
    return {
      id: rows[0].id,
      name: rows[0].name,
      config: {
        minCtcMultiplier: Number(rows[0].minCtcMultiplier) || 1.0,
        maxAcceptedOffers: rows[0].maxAcceptedOffers || 2,
        allowSameCtcUpgrade: rows[0].allowSameCtcUpgrade,
      },
    };
  }

  return {
    id: null,
    name: "Default Campus Policy",
    config: DEFAULT_POLICY,
  };
}

export async function getActivePlacementPolicy(): Promise<{
  id: number | null;
  name: string;
  config: PlacementPolicyConfig;
}> {
  try {
    return await fetchActivePolicyFromDb();
  } catch {
    // Do NOT cache transient DB failures — return default fallback cleanly
    return {
      id: null,
      name: "Default Campus Policy",
      config: DEFAULT_POLICY,
    };
  }
}
