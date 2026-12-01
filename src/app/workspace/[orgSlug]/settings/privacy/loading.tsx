import { Panel } from "@/components/shared/card";
import { FieldSkeleton, LoadingRegion, SectionTitleSkeleton, SkeletonText } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/** Settings › Privacy body: the log-a-request form beside the requests list. */
export default function Loading() {
  return (
    <LoadingRegion className="grid gap-6 xl:grid-cols-[1fr_1.2fr]">
      <Panel>
        <SectionTitleSkeleton width="w-40" />
        <SkeletonText className="mb-4" bar="w-80 max-w-full" />
        <div className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FieldSkeleton label="w-16" />
            <FieldSkeleton label="w-24" />
          </div>
          <FieldSkeleton label="w-28" />
          <FieldSkeleton label="w-20" control="h-16" />
          <Skeleton className="h-10 w-32 rounded-full" />
        </div>
      </Panel>
      <Panel>
        <SectionTitleSkeleton width="w-28" />
        <div className="divide-y divide-border/60">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="grid gap-2 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <SkeletonText className="h-6 w-40 max-w-full" />
                <Skeleton className="h-8 w-24 rounded-full" />
              </div>
              <SkeletonText bar="w-56 max-w-full" />
            </div>
          ))}
        </div>
      </Panel>
    </LoadingRegion>
  );
}
