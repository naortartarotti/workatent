import { Skeleton } from "@/components/ui/skeleton";
import { HeaderSkeleton, SkeletonPage } from "@/components/shared/skeletons";

/** Mirrors Commissions: header, four compact KPI tiles, search, then the placements table (5 columns). */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderSkeleton />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="grid gap-1.5 rounded-2xl bg-muted/60 px-3 py-2.5">
            <Skeleton className="h-3 w-20 rounded-md" />
            <Skeleton className="h-5 w-28 rounded-md" />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Skeleton className="h-10 flex-1 rounded-xl" />
        <Skeleton className="h-10 w-full rounded-xl sm:w-24" />
      </div>
      <div className="overflow-hidden rounded-3xl border border-card-border bg-card">
        <div className="overflow-x-auto">
          <div className="min-w-[760px]">
            <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] gap-4 border-b border-border px-5 py-3">
              <Skeleton className="h-4 w-20 rounded-md" />
              <Skeleton className="h-4 w-12 rounded-md" />
              <Skeleton className="ml-auto h-4 w-10 rounded-md" />
              <Skeleton className="ml-auto h-4 w-14 rounded-md" />
              <Skeleton className="ml-auto h-4 w-14 rounded-md" />
            </div>
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] items-center gap-4 border-b border-border/60 px-5 py-3.5 last:border-0"
              >
                <div className="grid gap-1.5">
                  <Skeleton className="h-4 w-48 max-w-full rounded-md" />
                  <Skeleton className="h-3 w-32 max-w-full rounded-md" />
                </div>
                <Skeleton className="h-4 w-20 rounded-md" />
                <Skeleton className="ml-auto h-4 w-24 rounded-md" />
                <div className="ml-auto grid justify-items-end gap-1">
                  <Skeleton className="h-4 w-20 rounded-md" />
                  <Skeleton className="h-3 w-14 rounded-md" />
                </div>
                <Skeleton className="ml-auto h-6 w-24 rounded-full" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </SkeletonPage>
  );
}
