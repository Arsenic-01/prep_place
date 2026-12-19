import "server-only";

export type YouTubeVideoResult = {
  videoId: string;
  title: string;
  channel: string;
  url: string;
  thumbnail: string;
  duration: string;
  durationSeconds: number;
  viewsText: string;
  viewsNumeric: number;
  publishedText: string;
  queryTopic: string;
  rankScore: number; // 0-100 multi-signal score
};

const CACHE_TTL_MS = 1000 * 60 * 60 * 3; // 3 hours
const searchCache = new Map<
  string,
  { timestamp: number; results: YouTubeVideoResult[] }
>();

function parseDurationToSeconds(text: string): number {
  if (!text) return 0;
  const parts = text.split(":").map((p) => Number(p));
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] ?? 0;
}

function parseViews(text: string): number {
  if (!text) return 0;
  const clean = text.toLowerCase().replace(/views?|,/g, "").trim();
  const num = parseFloat(clean);
  if (Number.isNaN(num)) return 0;
  if (clean.includes("b")) return Math.round(num * 1_000_000_000);
  if (clean.includes("m")) return Math.round(num * 1_000_000);
  if (clean.includes("k")) return Math.round(num * 1_000);
  return Math.round(num);
}

function computeRankScore(
  title: string,
  queryTopic: string,
  viewsNumeric: number,
  durationSeconds: number,
): number {
  const lowerTitle = title.toLowerCase();
  const topicTokens = queryTopic
    .toLowerCase()
    .split(/[^a-z0-9+#.]+/)
    .filter((t) => t.length >= 2);

  // 1. Query topic overlap (0..40)
  const matched = topicTokens.filter((t) => lowerTitle.includes(t)).length;
  const relevanceScore =
    topicTokens.length > 0 ? (matched / topicTokens.length) * 40 : 20;

  // 2. View authority on log scale (0..30)
  const logViews = viewsNumeric > 0 ? Math.log10(viewsNumeric) : 0;
  const viewScore = Math.min(30, Math.max(0, ((logViews - 2) / 5) * 30));

  // 3. Lecture duration sweet-spot (0..20) — penalizes Shorts (<3m), rewards substantive lectures (15m+)
  let durationScore = 8;
  if (durationSeconds > 0 && durationSeconds < 180) durationScore = 1;
  else if (durationSeconds >= 180 && durationSeconds < 900) durationScore = 10;
  else if (durationSeconds >= 900 && durationSeconds <= 36000) durationScore = 20;
  else if (durationSeconds > 36000) durationScore = 16;

  // 4. Educational intent bonus (0..10)
  const eduKeywords = [
    "full course",
    "tutorial",
    "one shot",
    "crash course",
    "complete",
    "interview",
    "placement",
    "explained",
    "roadmap",
    "masterclass",
  ];
  const eduBonus = eduKeywords.some((k) => lowerTitle.includes(k)) ? 10 : 0;

  return Math.min(
    100,
    Math.round(relevanceScore + viewScore + durationScore + eduBonus),
  );
}

function extractJsonAfterMarker(html: string, marker: string): unknown | null {
  const idx = html.indexOf(marker);
  if (idx === -1) return null;

  const start = html.indexOf("{", idx + marker.length);
  if (start === -1) return null;

  let depth = 0;
  let inString = false;
  let escape = false;

  for (let i = start; i < html.length; i++) {
    const ch = html[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (ch === "\\" && inString) {
      escape = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (!inString) {
      if (ch === "{") depth++;
      else if (ch === "}") {
        depth--;
        if (depth === 0) {
          try {
            return JSON.parse(html.slice(start, i + 1));
          } catch {
            return null;
          }
        }
      }
    }
  }
  return null;
}

type VideoRendererLike = {
  videoId?: string;
  title?: { runs?: { text?: string }[]; simpleText?: string };
  ownerText?: { runs?: { text?: string }[] };
  longBylineText?: { runs?: { text?: string }[] };
  lengthText?: { simpleText?: string };
  viewCountText?: { simpleText?: string; runs?: { text?: string }[] };
  publishedTimeText?: { simpleText?: string };
  thumbnail?: { thumbnails?: { url?: string }[] };
};

function collectVideoRenderers(
  node: unknown,
  out: VideoRendererLike[],
  depth = 0,
) {
  if (!node || depth > 14 || out.length >= 25) return;
  if (Array.isArray(node)) {
    for (const item of node) collectVideoRenderers(item, out, depth + 1);
    return;
  }
  if (typeof node !== "object") return;
  const obj = node as Record<string, unknown>;
  if (obj.videoRenderer && typeof obj.videoRenderer === "object") {
    out.push(obj.videoRenderer as VideoRendererLike);
    return;
  }
  for (const val of Object.values(obj)) {
    collectVideoRenderers(val, out, depth + 1);
  }
}

async function fetchViaYouTubeDataApi(
  topic: string,
  searchQuery: string,
  limit: number,
  apiKey: string,
): Promise<YouTubeVideoResult[]> {
  const searchUrl = new URL("https://www.googleapis.com/youtube/v3/search");
  searchUrl.searchParams.set("part", "snippet");
  searchUrl.searchParams.set("q", searchQuery);
  searchUrl.searchParams.set("type", "video");
  searchUrl.searchParams.set("maxResults", String(Math.min(12, limit * 2)));
  searchUrl.searchParams.set("order", "relevance");
  searchUrl.searchParams.set("key", apiKey);

  const searchRes = await fetch(searchUrl.toString(), {
    next: { revalidate: 3600 },
    signal: AbortSignal.timeout(7000),
  });
  if (!searchRes.ok) return [];
  const searchData = (await searchRes.json()) as {
    items?: {
      id?: { videoId?: string };
      snippet?: {
        title?: string;
        channelTitle?: string;
        publishedAt?: string;
        thumbnails?: { high?: { url?: string }; medium?: { url?: string } };
      };
    }[];
  };

  const ids = (searchData.items ?? [])
    .map((i) => i.id?.videoId)
    .filter((x): x is string => Boolean(x));
  if (ids.length === 0) return [];

  const statsUrl = new URL("https://www.googleapis.com/youtube/v3/videos");
  statsUrl.searchParams.set("part", "statistics,contentDetails");
  statsUrl.searchParams.set("id", ids.join(","));
  statsUrl.searchParams.set("key", apiKey);
  const statsRes = await fetch(statsUrl.toString(), {
    next: { revalidate: 3600 },
    signal: AbortSignal.timeout(7000),
  });
  const statsJson = statsRes.ok
    ? ((await statsRes.json()) as {
        items?: {
          id: string;
          statistics?: { viewCount?: string };
          contentDetails?: { duration?: string };
        }[];
      })
    : { items: [] };

  const statsById = new Map(
    (statsJson.items ?? []).map((it) => [it.id, it]),
  );

  const parseIsoDuration = (iso: string): { secs: number; text: string } => {
    const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    if (!m) return { secs: 0, text: "" };
    const h = Number(m[1] ?? 0);
    const min = Number(m[2] ?? 0);
    const s = Number(m[3] ?? 0);
    const secs = h * 3600 + min * 60 + s;
    const text =
      h > 0
        ? `${h}:${String(min).padStart(2, "0")}:${String(s).padStart(2, "0")}`
        : `${min}:${String(s).padStart(2, "0")}`;
    return { secs, text };
  };

  const mapped: YouTubeVideoResult[] = [];
  for (const item of searchData.items ?? []) {
    const vid = item.id?.videoId;
    const title = item.snippet?.title;
    if (!vid || !title) continue;

    const st = statsById.get(vid);
    const viewsNumeric = Number(st?.statistics?.viewCount ?? 0);
    const { secs, text } = parseIsoDuration(st?.contentDetails?.duration ?? "");
    const viewsText =
      viewsNumeric >= 1_000_000
        ? `${(viewsNumeric / 1_000_000).toFixed(1)}M views`
        : viewsNumeric >= 1_000
          ? `${Math.round(viewsNumeric / 1_000)}K views`
          : `${viewsNumeric} views`;

    mapped.push({
      videoId: vid,
      title,
      channel: item.snippet?.channelTitle ?? "YouTube",
      url: `https://www.youtube.com/watch?v=${vid}`,
      thumbnail:
        item.snippet?.thumbnails?.high?.url ??
        item.snippet?.thumbnails?.medium?.url ??
        `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
      duration: text,
      durationSeconds: secs,
      viewsText,
      viewsNumeric,
      publishedText: item.snippet?.publishedAt
        ? new Date(item.snippet.publishedAt).toLocaleDateString()
        : "",
      queryTopic: topic,
      rankScore: computeRankScore(title, topic, viewsNumeric, secs),
    });
  }

  return mapped
    .filter((v) => v.durationSeconds === 0 || v.durationSeconds >= 180)
    .sort((a, b) => b.rankScore - a.rankScore)
    .slice(0, limit);
}

async function fetchViaPublicYouTubeSearch(
  topic: string,
  searchQuery: string,
  limit: number,
): Promise<YouTubeVideoResult[]> {
  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    searchQuery,
  )}`;

  const res = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
      "Accept-Language": "en-US,en;q=0.9",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(7000),
  });

  if (!res.ok) return [];
  const html = await res.text();
  const data =
    extractJsonAfterMarker(html, "var ytInitialData =") ??
    extractJsonAfterMarker(html, 'window["ytInitialData"] =');
  if (!data) return [];

  const renderers: VideoRendererLike[] = [];
  collectVideoRenderers(data, renderers);

  const seen = new Set<string>();
  const results: YouTubeVideoResult[] = [];

  for (const vr of renderers) {
    const videoId = vr.videoId;
    if (!videoId || seen.has(videoId)) continue;
    seen.add(videoId);

    const title =
      vr.title?.runs?.map((r) => r.text ?? "").join("") ||
      vr.title?.simpleText ||
      "";
    if (!title) continue;

    const channel =
      vr.ownerText?.runs?.[0]?.text ||
      vr.longBylineText?.runs?.[0]?.text ||
      "YouTube";
    const duration = vr.lengthText?.simpleText ?? "";
    const durationSeconds = parseDurationToSeconds(duration);
    const viewsText =
      vr.viewCountText?.simpleText ||
      vr.viewCountText?.runs?.map((r) => r.text ?? "").join("") ||
      "";
    const viewsNumeric = parseViews(viewsText);
    const publishedText = vr.publishedTimeText?.simpleText ?? "";
    const thumbnail = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

    // Skip Shorts / tiny clips (< 2 min)
    if (durationSeconds > 0 && durationSeconds < 120) continue;

    results.push({
      videoId,
      title,
      channel,
      url: `https://www.youtube.com/watch?v=${videoId}`,
      thumbnail,
      duration: duration || "Video",
      durationSeconds,
      viewsText: viewsText || "YouTube",
      viewsNumeric,
      publishedText,
      queryTopic: topic,
      rankScore: computeRankScore(title, topic, viewsNumeric, durationSeconds),
    });
  }

  return results
    .sort((a, b) => b.rankScore - a.rankScore)
    .slice(0, limit);
}

/**
 * Fetches live top YouTube lectures for a given topic.
 * Uses YouTube Data API v3 when YOUTUBE_API_KEY is configured,
 * otherwise parses live public YouTube search results (ytInitialData)
 * and caches results in memory for 3 hours.
 */
export async function searchYouTubeLecturesRealtime(
  topic: string,
  intent: "full course tutorial" | "interview preparation" = "full course tutorial",
  limit = 6,
): Promise<YouTubeVideoResult[]> {
  const cleanTopic = topic.trim();
  if (!cleanTopic) return [];

  const cacheKey = `${cleanTopic.toLowerCase()}::${intent}::${limit}`;
  const cached = searchCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.results;
  }

  const searchQuery = `${cleanTopic} ${intent}`;
  let results: YouTubeVideoResult[] = [];

  try {
    const apiKey = process.env.YOUTUBE_API_KEY;
    if (apiKey) {
      results = await fetchViaYouTubeDataApi(
        cleanTopic,
        searchQuery,
        limit,
        apiKey,
      );
    }
    if (results.length === 0) {
      results = await fetchViaPublicYouTubeSearch(
        cleanTopic,
        searchQuery,
        limit,
      );
    }
  } catch (err) {
    console.warn(
      "YouTube realtime search unavailable for:",
      cleanTopic,
      err instanceof Error ? err.message : err,
    );
    results = [];
  }

  if (results.length > 0) {
    searchCache.set(cacheKey, { timestamp: Date.now(), results });
  }
  return results;
}
