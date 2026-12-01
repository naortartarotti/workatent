import { LoadingRegion, PageHeaderSkeleton, SkeletonText } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Mirrors Opportunities: header, the status pills + group/sort toggles, then one card per job (or
 * candidate) with its matched rows. The details panel only opens on selection, so it is not drawn.
 */
export default function Loading() {
  return (
    <LoadingRegion className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <PageHeaderSkeleton title="w-48" />
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1 rounded-full border border-border bg-card p-1">
            {["w-24", "w-20", "w-24", "w-28"].map((w, i) => (
              <Skeleton key={i} className={`h-9 rounded-full ${w} ${i > 0 ? "bg-muted" : ""}`} />
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Skeleton className="h-8 w-44 rounded-full bg-muted" />
            <Skeleton className="h-8 w-40 rounded-full bg-muted" />
          </div>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
          {[3, 2].map((rows, s) => (
            <div key={s} className="rounded-3xl border border-border/60 bg-card p-2">
              <div className="flex flex-col gap-2 px-4 pt-3 pb-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                <div className="min-w-0">
                  <SkeletonText className="h-7 w-56 max-w-full" />
                  <SkeletonText className="mt-0.5 w-72 max-w-full" />
                </div>
                <div className="min-w-0 sm:shrink-0 sm:text-right">
                  <SkeletonText className="h-7 w-24 sm:ml-auto" />
                  <SkeletonText className="h-4 w-20 sm:ml-auto" />
                </div>
              </div>
              <div className="grid grid-cols-[minmax(0,1fr)] gap-0.5 border-t border-border/60 pt-1.5">
                {Array.from({ length: rows }).map((_, i) => (
                  <div key={i} className="flex flex-wrap items-center gap-3 rounded-2xl px-3 py-2.5 sm:flex-nowrap">
                    <Skeleton className="size-11 shrink-0 rounded-full" />
                    <div className="min-w-0 flex-1 basis-40 sm:basis-auto">
                      <SkeletonText className="h-6" bar="w-44 max-w-full" />
                      <SkeletonText className="mt-0.5" bar="w-56 max-w-full" />
                    </div>
                    <div className="hidden shrink-0 sm:block">
                      <SkeletonText className="ml-auto w-16" />
                      <SkeletonText className="h-4 w-20" />
                    </div>
                    <div className="ml-auto flex shrink-0 items-center gap-1">
                      <Skeleton className="h-8 w-20 rounded-full" />
                      <Skeleton className="ml-1 h-8 w-20 rounded-full" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </LoadingRegion>
  );
}
