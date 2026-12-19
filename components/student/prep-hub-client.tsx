"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ExternalLink,
  Loader2,
  Play,
  Search,
  Eye,
  Clock,
  Check,
  ThumbsUp,
} from "lucide-react";
import { toast } from "sonner";

import {
  recordPrepInteractionAction,
  searchLiveYouTubeAction,
  type PrepSkillGap,
} from "@/actions/prep.actions";
import type { YouTubeVideoResult } from "@/lib/youtube-search";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";

const CORE_TOPICS = [
  "Data Structures and Algorithms",
  "DBMS Normalization & SQL",
  "Operating Systems",
  "Computer Networks",
  "System Design",
  "OOP Interview Questions",
];

export function PrepHubClient({
  skillGaps,
  defaultTopic,
  initialVideos,
  initialInteractions = {},
}: {
  skillGaps: PrepSkillGap[];
  defaultTopic: string;
  initialVideos: YouTubeVideoResult[];
  initialInteractions?: Record<string, "watched" | "helpful" | "cleared_round">;
}) {
  const queryClient = useQueryClient();
  const [topic, setTopic] = useState(defaultTopic);
  const [activeTopic, setActiveTopic] = useState(defaultTopic);
  const [intent, setIntent] = useState<
    "full course tutorial" | "interview preparation"
  >("full course tutorial");
  const [interactions, setInteractions] = useState(initialInteractions);
  const [savingId, setSavingId] = useState<string | null>(null);

  const isInitialQuery =
    activeTopic === defaultTopic && intent === "full course tutorial";

  const {
    data: videos = initialVideos,
    isFetching: loading,
  } = useQuery({
    queryKey: ["student", "youtube", activeTopic, intent],
    queryFn: async () => {
      const res = await searchLiveYouTubeAction(activeTopic, intent);
      if (!res.success) {
        toast.error(res.error || "Could not fetch YouTube videos.");
        return [];
      }
      return res.videos;
    },
    initialData: isInitialQuery ? initialVideos : undefined,
    staleTime: 30 * 60 * 1000, // Cache YouTube results for 30 min in client RAM
  });

  function runSearch(
    targetTopic: string,
    targetIntent: "full course tutorial" | "interview preparation" = intent,
  ) {
    const clean = targetTopic.trim();
    if (clean.length < 2) return;
    setActiveTopic(clean);
    setTopic(clean);
    setIntent(targetIntent);
  }

  async function handleInteraction(
    video: YouTubeVideoResult,
    status: "watched" | "helpful",
  ) {
    setSavingId(video.videoId);
    try {
      const res = await recordPrepInteractionAction({
        videoId: video.videoId,
        videoTitle: video.title,
        videoUrl: video.url,
        channel: video.channel,
        topic: activeTopic,
        status,
      });
      if (res.success) {
        setInteractions((prev) => ({ ...prev, [video.videoId]: status }));
        queryClient.invalidateQueries({ queryKey: ["admin", "analytics"] });
        toast.success(
          status === "helpful" ? "Marked as helpful!" : "Marked as watched!",
        );
      } else {
        toast.error(res.error || "Could not save status.");
      }
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Live Topic Search & Intent Bar */}
      <Card className="surface-elevated rounded-2xl">
        <CardContent className="p-5 space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runSearch(topic, intent);
            }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                placeholder="Search any topic (e.g. Dynamic Programming, PostgreSQL Joins, React)..."
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="pl-9 h-9"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={intent}
                onChange={(e) => {
                  const nextIntent = e.target.value as
                    | "full course tutorial"
                    | "interview preparation";
                  setIntent(nextIntent);
                  if (activeTopic) runSearch(activeTopic, nextIntent);
                }}
                className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
              >
                <option value="full course tutorial">Full Course / Tutorial</option>
                <option value="interview preparation">Interview Prep</option>
              </select>

              <Button type="submit" disabled={loading || topic.trim().length < 2}>
                {loading ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  "Find Lectures"
                )}
              </Button>
            </div>
          </form>

          {/* Skill Gaps Quick Select */}
          {skillGaps.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                From your missing &amp; weak skills (* = mandatory)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {skillGaps.map((g) => {
                  const isActive =
                    activeTopic.toLowerCase() === g.skillName.toLowerCase();
                  return (
                    <button
                      key={g.skillName}
                      type="button"
                      onClick={() => runSearch(g.skillName)}
                      className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors cursor-pointer ${
                        isActive
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background hover:bg-muted text-foreground"
                      }`}
                    >
                      {g.skillName}
                      {g.isMandatory ? " *" : ""}
                      {g.failedRoundBoost ? " · retry" : ""}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Core Placement Topics */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Core placement topics
            </p>
            <div className="flex flex-wrap gap-1.5">
              {CORE_TOPICS.map((ct) => {
                const isActive = activeTopic.toLowerCase() === ct.toLowerCase();
                return (
                  <button
                    key={ct}
                    type="button"
                    onClick={() => runSearch(ct)}
                    className={`rounded-full px-3 py-1 text-xs border transition-colors cursor-pointer ${
                      isActive
                        ? "bg-primary/15 text-primary border-primary/40 font-medium"
                        : "bg-muted/40 text-muted-foreground hover:text-foreground hover:bg-muted"
                    }`}
                  >
                    {ct}
                  </button>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Results Header */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold tracking-tight">
            Top YouTube Lectures for &ldquo;{activeTopic}&rdquo;
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Fetched live from YouTube and ranked by topic relevance, view count,
            and lecture duration.
          </p>
        </div>
        <a
          href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
            `${activeTopic} ${intent}`,
          )}`}
          target="_blank"
          rel="noreferrer"
          className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-1 shrink-0"
        >
          More on YouTube <ExternalLink className="size-3" />
        </a>
      </div>

      {/* Video Grid */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="rounded-2xl border bg-card overflow-hidden animate-pulse"
            >
              <div className="aspect-video bg-muted" />
              <div className="p-4 space-y-2">
                <div className="h-4 bg-muted rounded w-4/5" />
                <div className="h-3 bg-muted rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : videos.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {videos.map((v) => {
            const state = interactions[v.videoId];
            return (
              <div
                key={v.videoId}
                className="group surface-elevated rounded-2xl overflow-hidden flex flex-col transition-all hover:border-primary/40"
              >
                <a
                  href={v.url}
                  target="_blank"
                  rel="noreferrer"
                  className="relative aspect-video bg-muted overflow-hidden block"
                >
                  <img
                    src={v.thumbnail}
                    alt={v.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors flex items-center justify-center">
                    <span className="size-11 rounded-full bg-black/75 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Play className="size-5 fill-white ml-0.5" />
                    </span>
                  </div>
                  {v.duration && (
                    <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[11px] font-medium text-white flex items-center gap-1">
                      <Clock className="size-3" />
                      {v.duration}
                    </span>
                  )}
                </a>

                <div className="p-4 flex-1 flex flex-col gap-2">
                  <a
                    href={v.url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-sm leading-snug line-clamp-2 hover:text-primary transition-colors"
                  >
                    {v.title}
                  </a>
                  <p className="text-xs text-muted-foreground truncate">
                    {v.channel}
                  </p>

                  <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1 truncate">
                      <Eye className="size-3 shrink-0" />
                      {v.viewsText}
                    </span>
                    <Badge variant="secondary" className="text-[10px] shrink-0">
                      Score {v.rankScore}
                    </Badge>
                  </div>

                  {/* Closed-loop feedback actions */}
                  <div className="mt-auto pt-3 border-t border-border/60 flex items-center gap-2">
                    <Button
                      type="button"
                      size="xs"
                      variant={state === "watched" ? "default" : "outline"}
                      disabled={savingId === v.videoId}
                      onClick={() => handleInteraction(v, "watched")}
                      className="flex-1 gap-1"
                    >
                      <Check className="size-3" />
                      {state === "watched" ? "Watched" : "Mark Watched"}
                    </Button>
                    <Button
                      type="button"
                      size="xs"
                      variant={state === "helpful" ? "default" : "outline"}
                      disabled={savingId === v.videoId}
                      onClick={() => handleInteraction(v, "helpful")}
                      className="gap-1"
                    >
                      <ThumbsUp className="size-3" />
                      Helpful
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed bg-muted/20 p-10 text-center text-sm text-muted-foreground">
          No live videos loaded for &ldquo;{activeTopic}&rdquo;. Try another
          topic or open YouTube search directly using the link above.
        </div>
      )}
    </div>
  );
}
