import { cn } from "cn";
import { Progress } from "@/components/ui/progress";

type Tone = "primary" | "emerald" | "amber" | "violet" | "sky";

const toneStyles: Record<Tone, string> = {
  primary: "bg-primary/10 text-primary ring-primary/20",
  emerald:
    "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20",
  amber: "bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-amber-500/20",
  violet:
    "bg-violet-500/10 text-violet-600 dark:text-violet-400 ring-violet-500/20",
  sky: "bg-sky-500/10 text-sky-600 dark:text-sky-400 ring-sky-500/20",
};

export function StatCard({
  title,
  value,
  hint,
  icon: Icon,
  tone = "primary",
  progress,
}: {
  title: string;
  value: string | number;
  hint?: string;
  icon: React.ElementType;
  tone?: Tone;
  progress?: number;
}) {
  return (
    <div className="surface-elevated min-w-0 group rounded-2xl p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">{title}</p>
          <p className="text-3xl font-bold tracking-tight tabular-nums text-foreground">
            {value}
          </p>
        </div>
        <div
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-xl ring-1 transition-transform duration-200 group-hover:scale-105",
            toneStyles[tone],
          )}
        >
          <Icon className="size-5" />
        </div>
      </div>

      {typeof progress === "number" ? (
        <div className="mt-4 space-y-1.5">
          <Progress value={progress} />
          {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        </div>
      ) : (
        hint && <p className="mt-3 text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}
