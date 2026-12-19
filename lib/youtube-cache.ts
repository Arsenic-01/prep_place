import "server-only";
import { cacheLife, cacheTag } from "next/cache";

import { CACHE_TAGS } from "@/lib/cache-tags";
import {
  searchYouTubeLecturesRealtime,
  type YouTubeVideoResult,
} from "@/lib/youtube-search";

async function fetchYouTubeLecturesCached(
  topic: string,
  intent: "full course tutorial" | "interview preparation",
  limit: number,
) {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.prep);
  const videos = await searchYouTubeLecturesRealtime(topic, intent, limit);
  // Throw on empty/timeout so Next.js NEVER caches failed YouTube responses
  if (videos.length === 0) {
    throw new Error("YOUTUBE_EMPTY_RESULT");
  }
  return videos;
}

export async function getYouTubeLecturesSafe(
  topic: string,
  intent: "full course tutorial" | "interview preparation" = "full course tutorial",
  limit = 6,
): Promise<YouTubeVideoResult[]> {
  try {
    return await fetchYouTubeLecturesCached(topic, intent, limit);
  } catch {
    return [];
  }
}
