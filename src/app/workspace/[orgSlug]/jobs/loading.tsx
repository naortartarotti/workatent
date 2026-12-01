import { Panel } from "@/components/shared/card";
import { FilterBarSkeleton, LoadingRegion, PageHeaderSkeleton, SkeletonText } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/** Mirrors Jobs: header with New job, search + status filter, one card row per job. */
export default function Loading() {
  return (
    <LoadingRegion className="grid gap-6">
      <PageHeaderSkeleton title="w-24" actions={["w-32"]} />
      <FilterBarSkeleton select="sm:w-48" />
      <div className="grid gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Panel key={i} className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <SkeletonText className="h-6" bar="w-60 max-w-full" />
              <SkeletonText bar="w-80 max-w-full" />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <SkeletonText className="w-16" />
              <Skeleton className="h-8 w-24 rounded-full" />
            </div>
          </Panel>
        ))}
      </div>
    </LoadingRegion>
  );
}
