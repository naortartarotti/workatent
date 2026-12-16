import { Skeleton } from "@/components/ui/skeleton";
import { HeaderSkeleton, SkeletonPage } from "@/components/shared/skeletons";

const PANEL = "rounded-3xl border border-card-border bg-card p-6 shadow-card";

function Row() {
  return (
    <div className="flex items-center gap-3 py-2.5">
      <Skeleton className="size-11 shrink-0 rounded-xl" />
      <div className="grid min-w-0 flex-1 gap-1.5">
        <Skeleton className="h-4 w-40 max-w-full rounded-md" />
        <Skeleton className="h-3 w-28 max-w-full rounded-md" />
      </div>
      <Skeleton className="h-6 w-20 shrink-0 rounded-full" />
    </div>
  );
}

/**
 * Mirrors a job record: header (status + Pipeline / Edit / "⋯"), one summary line, then the 1.6fr / 1fr split:
 * "Candidates" (referred by partners, from your base) on the left; "Summary" (fee, facts, requirements,
 * collapsed description and partner visibility) on the right.
 */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderSkeleton actions={4} />

      <div className="-mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
        <Skeleton className="h-4 w-36 rounded-md" />
        <Skeleton className="h-4 w-44 rounded-md" />
        <Skeleton className="h-4 w-20 rounded-md" />
        <Skeleton className="h-4 w-24 rounded-md" />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className={`${PANEL} grid min-w-0 gap-6`}>
          <Skeleton className="h-6 w-32 rounded-lg" />
          <div className="-mt-2 grid gap-2">
            <Skeleton className="h-4 w-44 rounded-md" />
            <div className="grid gap-0.5">
              {Array.from({ length: 3 }).map((_, i) => <Row key={i} />)}
            </div>
          </div>
          <div className="grid gap-2 border-t border-border/60 pt-5">
            <Skeleton className="h-4 w-36 rounded-md" />
            <Skeleton className="h-3 w-64 max-w-full rounded-md" />
            <div className="grid gap-0.5">
              {Array.from({ length: 2 }).map((_, i) => <Row key={i} />)}
            </div>
          </div>
        </div>

        <div className={`${PANEL} grid min-w-0 gap-5`}>
          <Skeleton className="h-6 w-28 rounded-lg" />
          <div className="-mt-2 grid gap-2">
            <Skeleton className="h-3 w-24 rounded-md" />
            <Skeleton className="h-8 w-32 rounded-lg" />
            <Skeleton className="h-4 w-4/5 rounded-md" />
          </div>
          <div className="grid gap-2.5 border-t border-border/60 pt-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between gap-4">
                <Skeleton className="h-4 w-20 rounded-md" />
                <Skeleton className="h-4 w-28 max-w-full rounded-md" />
              </div>
            ))}
          </div>
          <div className="grid gap-2 border-t border-border/60 pt-4">
            <Skeleton className="h-3 w-24 rounded-md" />
            <div className="flex flex-wrap gap-1.5">
              {["w-16", "w-20", "w-14", "w-24"].map((w, i) => <Skeleton key={i} className={`h-6 ${w} rounded-full`} />)}
            </div>
          </div>
          <div className="grid gap-3">
            <Skeleton className="h-5 w-full rounded-md" />
            <Skeleton className="h-5 w-full rounded-md" />
          </div>
        </div>
      </div>
    </SkeletonPage>
  );
}
