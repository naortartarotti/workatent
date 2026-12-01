import { Panel } from "@/components/shared/card";
import { LoadingRegion, PageHeaderSkeleton, SkeletonText } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Mirrors the Overview: header, pipeline chart beside the three stacked stats, attention queue,
 * best opportunities and the two recruiting-activity panels. The getting-started widget is omitted:
 * it only shows for new workspaces.
 */
export default function Loading() {
  return (
    <LoadingRegion className="grid grid-cols-[minmax(0,1fr)] gap-8">
      <PageHeaderSkeleton title="w-64" />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        {/* PipelineChart */}
        <Panel className="flex h-full flex-col gap-5 p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <SkeletonText className="h-7 w-40" />
              <SkeletonText className="w-56 max-w-full" />
            </div>
            <Skeleton className="h-9 w-44 rounded-full" />
          </div>
          <SkeletonText className="h-9" bar="w-32" />
          <div className="grid flex-1 content-center gap-3">
            {["w-full", "w-4/5", "w-3/5", "w-2/5", "w-1/5"].map((w, i) => (
              <div key={i} className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-3 sm:grid-cols-[7.5rem_minmax(0,1fr)]">
                <SkeletonText bar="w-20" />
                <span className="flex h-8 items-center border-l border-border">
                  <Skeleton className={`h-5 rounded-l-none rounded-r-[4px] ${w}`} />
                </span>
              </div>
            ))}
          </div>
          <SkeletonText bar="w-36" />
        </Panel>
        {/* OverviewStats (stacked) */}
        <div className="grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-[minmax(0,1fr)] lg:auto-rows-fr">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="min-h-[68px] rounded-2xl sm:min-h-[104px]" />
          ))}
        </div>
      </div>
      {/* AttentionQueue */}
      <Panel className="p-2 sm:p-3">
        <SkeletonText className="mx-3 mt-2 mb-1 h-7" bar="w-44" />
        <div className="divide-y divide-border/60">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex min-h-14 items-center gap-3 px-3 py-3">
              <Skeleton className="size-9 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1">
                <SkeletonText bar="w-56 max-w-full" />
                <SkeletonText className="mt-0.5" bar="w-72 max-w-full" />
              </div>
              <Skeleton className="hidden h-8 w-24 shrink-0 rounded-full sm:block" />
            </div>
          ))}
        </div>
      </Panel>
      {/* BestOpportunities */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <SkeletonText className="h-7 w-48 max-w-full" />
          <SkeletonText className="w-16 shrink-0" />
        </div>
        <Panel className="p-2 sm:p-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 px-3 py-3 sm:gap-4">
              <Skeleton className="size-11 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1">
                <SkeletonText bar="w-56 max-w-full" />
                <SkeletonText bar="w-72 max-w-full" />
              </div>
              <Skeleton className="h-8 w-20 shrink-0 rounded-full" />
            </div>
          ))}
        </Panel>
      </div>
      {/* RecruitingActivity */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
        <SkeletonText className="h-7" bar="w-44" />
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <Panel key={i} className="flex flex-col gap-3 p-4">
              <div className="flex items-center justify-between gap-3">
                <SkeletonText className="h-6 w-32" />
                <SkeletonText className="w-16 shrink-0" />
              </div>
              <div className="grid grid-cols-3 gap-2">
                {Array.from({ length: 3 }).map((_, j) => (
                  <Skeleton key={j} className="h-[62px] rounded-2xl bg-muted/60" />
                ))}
              </div>
            </Panel>
          ))}
        </div>
      </div>
    </LoadingRegion>
  );
}
