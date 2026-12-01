import { Panel } from "@/components/shared/card";
import { LoadingRegion, PageHeaderSkeleton, SectionTitleSkeleton, SkeletonText } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/** Mirrors a report: header, status panel, "What you sent" details, timeline. */
export default function Loading() {
  return (
    <LoadingRegion className="grid gap-6">
      <PageHeaderSkeleton title="w-72" description={false} />
      <Panel className="grid gap-3">
        <Skeleton className="h-8 w-32 rounded-full" />
        <SkeletonText className="h-[22px]" bar="w-full max-w-2xl" />
        <SkeletonText className="h-[22px]" bar="w-2/3 max-w-xl" />
      </Panel>
      <Panel className="grid gap-4">
        <SectionTitleSkeleton width="w-36" />
        <div className="grid gap-3 sm:grid-cols-[160px_minmax(0,1fr)]">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="contents">
              <SkeletonText bar="w-24" />
              <SkeletonText bar="w-64 max-w-full" />
            </div>
          ))}
        </div>
      </Panel>
      <Panel className="grid gap-3">
        <SectionTitleSkeleton width="w-28" />
        <div className="grid gap-3 border-l border-border pl-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="grid gap-1">
              <SkeletonText className="h-4" bar="w-24" />
              <SkeletonText bar="w-72 max-w-full" />
            </div>
          ))}
        </div>
      </Panel>
    </LoadingRegion>
  );
}
