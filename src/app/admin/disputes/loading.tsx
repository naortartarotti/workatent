import { Panel } from "@/components/shared/card";
import { LoadingRegion, PageHeaderSkeleton, SectionPanelSkeleton, SegmentedNavSkeleton, SkeletonText } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/** Mirrors Admin › Disputes: header, filter tabs, the open dispute cards (two columns), history. */
export default function Loading() {
  return (
    <LoadingRegion className="grid gap-6">
      <PageHeaderSkeleton title="w-32" />
      <SegmentedNavSkeleton segments={["w-20", "w-24", "w-24"]} />
      <div className="grid gap-3 lg:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Panel key={i} className="grid h-full gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <SkeletonText className="h-6 w-48 max-w-full" />
              <Skeleton className="h-8 w-24 rounded-full" />
            </div>
            <SkeletonText bar="w-64 max-w-full" />
            <SkeletonText bar="w-40" />
          </Panel>
        ))}
      </div>
      <SectionPanelSkeleton title="w-24" lines={3} />
    </LoadingRegion>
  );
}
