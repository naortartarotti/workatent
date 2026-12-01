import { Panel } from "@/components/shared/card";
import { InfoRowSkeleton, LoadingRegion, PageHeaderSkeleton, SkeletonText } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Mirrors the referral composer: header (+ Report a problem), then the candidate column (summary,
 * experience, details, documents) beside the 380px aside (job fit, consent and send).
 */
export default function Loading() {
  return (
    <LoadingRegion className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <PageHeaderSkeleton title="w-56" description="w-[32rem]" actions={["w-40"]} />
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)]">
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SkeletonText className="h-7 w-48 max-w-full" />
            <Skeleton className="h-8 w-28 rounded-full" />
          </div>
          <Panel className="grid gap-4 p-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex gap-3">
                <Skeleton className="size-9 shrink-0 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <SkeletonText bar="w-48" />
                  <SkeletonText className="h-4" bar="w-32" />
                </div>
              </div>
            ))}
          </Panel>
          <Panel className="p-6">
            <div className="grid gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <InfoRowSkeleton key={i} value="w-40" />
              ))}
            </div>
          </Panel>
          <Panel className="p-6">
            <SkeletonText className="mb-3 h-6" bar="w-28" />
            <div className="grid gap-2 sm:grid-cols-2">
              <Skeleton className="h-14 rounded-2xl bg-muted/50" />
              <Skeleton className="h-14 rounded-2xl bg-muted/50" />
            </div>
          </Panel>
        </div>
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
          <Panel className="p-6">
            <div className="flex items-center gap-3">
              <Skeleton className="size-14 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1">
                <SkeletonText className="h-6" bar="w-40" />
                <SkeletonText bar="w-28" />
              </div>
            </div>
            <div className="mt-4 grid gap-2">
              {["w-56", "w-48", "w-52"].map((w, i) => (
                <SkeletonText key={i} bar={`${w} max-w-full`} />
              ))}
            </div>
          </Panel>
          <Panel className="grid gap-5 p-6">
            <div className="grid gap-3">
              <SkeletonText bar="w-36" />
              <div className="grid gap-2">
                <Skeleton className="h-16 rounded-2xl bg-muted/50" />
                <Skeleton className="h-16 rounded-2xl bg-muted/50" />
              </div>
            </div>
            <div className="grid gap-2 border-t border-border/60 pt-5">
              <SkeletonText bar="w-56 max-w-full" />
              <Skeleton className="h-11 w-full rounded-full" />
            </div>
          </Panel>
        </div>
      </div>
    </LoadingRegion>
  );
}
