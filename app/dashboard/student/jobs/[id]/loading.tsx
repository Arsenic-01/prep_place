import { Skeleton } from "@/components/ui/skeleton";

export default function JobDetailLoading() {
  return (
    <div className="max-w-5xl mx-auto w-full flex flex-col gap-7 px-4 sm:px-6 lg:px-8 pb-12">
      <div className="space-y-4">
        <Skeleton className="h-4 w-28" />
        <div className="rounded-2xl border bg-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2.5 flex-1">
            <Skeleton className="h-8 w-72 max-w-full" />
            <Skeleton className="h-4 w-48" />
          </div>
          <Skeleton className="h-10 w-36 rounded-lg" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
      </div>

      <Skeleton className="h-44 rounded-2xl" />
      <Skeleton className="h-64 rounded-2xl" />
      <Skeleton className="h-52 rounded-2xl" />
    </div>
  );
}
