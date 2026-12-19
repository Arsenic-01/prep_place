import { Skeleton } from "@/components/ui/skeleton";

export default function JobsCatalogLoading() {
  return (
    <div className="max-w-6xl mx-auto w-full flex flex-col gap-6 px-4 sm:px-6 lg:px-8 pb-12">
      <div className="space-y-2">
        <Skeleton className="h-3.5 w-36" />
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-4 w-full max-w-lg" />
      </div>
      <Skeleton className="h-10 w-64 rounded-xl" />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-64 rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
