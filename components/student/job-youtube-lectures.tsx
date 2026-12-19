import Link from "next/link";
import { PlayCircle } from "lucide-react";

import { getYouTubeLecturesSafe } from "@/lib/youtube-cache";
import { Skeleton } from "@/components/ui/skeleton";

export function JobYouTubeLecturesSkeleton() {
  return (
    <div className="space-y-3 pt-2">
      <div className="flex items-center justify-between gap-2">
        <Skeleton className="h-4 w-52" />
        <Skeleton className="h-3.5 w-24" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-24 rounded-xl" />
      </div>
    </div>
  );
}

export async function JobYouTubeLectures({ topic }: { topic: string }) {
  const recommendedLectures = await getYouTubeLecturesSafe(
    topic,
    "interview preparation",
    4,
  );

  if (recommendedLectures.length === 0) return null;

  return (
    <div className="space-y-3 pt-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold flex items-center gap-1.5">
          <PlayCircle className="size-4 text-primary" />
          Recommended YouTube Lectures
        </p>
        <Link
          href="/dashboard/student/prep"
          className="text-xs font-medium text-primary hover:underline"
        >
          Full Study Plan &rarr;
        </Link>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {recommendedLectures.map((lec) => (
          <a
            key={lec.videoId}
            href={lec.url}
            target="_blank"
            rel="noreferrer"
            className="group rounded-xl border overflow-hidden hover:border-primary/40 transition-colors flex flex-col sm:flex-row gap-3 p-2.5"
          >
            <div className="relative sm:w-36 aspect-video rounded-lg overflow-hidden bg-muted shrink-0">
              <img
                src={lec.thumbnail}
                alt={lec.title}
                loading="lazy"
                className="h-full w-full object-cover"
              />
              {lec.duration && (
                <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 py-0.5 font-mono text-[10px] text-white">
                  {lec.duration}
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1 flex flex-col justify-between py-0.5">
              <p className="font-semibold text-xs leading-snug line-clamp-2 group-hover:text-primary transition-colors">
                {lec.title}
              </p>
              <p className="text-[11px] text-muted-foreground mt-1 truncate">
                {lec.channel} · {lec.viewsText}
              </p>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
