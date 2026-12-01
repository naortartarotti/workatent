import { Panel } from "@/components/shared/card";
import { LoadingRegion, PageHeaderSkeleton, SkeletonText } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/** Mirrors Your reports: header, then one panel per report (category, about line, status + Open). */
export default function Loading() {
  return (
    <LoadingRegion className="grid gap-6">
      <PageHeaderSkeleton title="w-40" />
      <div className="grid gap-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Panel key={i} className="grid gap-3 p-4 sm:flex sm:items-center sm:justify-between">
            <div className="grid min-w-0 gap-1">
              <SkeletonText className="h-6 w-48 max-w-full" />
              <SkeletonText className="w-64 max-w-full" />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Skeleton className="h-8 w-28 rounded-full" />
              <Skeleton className="h-11 w-20 rounded-full sm:h-9" />
            </div>
          </Panel>
        ))}
      </div>
    </LoadingRegion>
  );
}
