import { Panel } from "@/components/shared/card";
import { FieldSkeleton, LoadingRegion, SectionTitleSkeleton, SkeletonText } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Settings › Organization. The settings layout (header + tabs) stays on screen, so this only draws
 * the page body: the organization form beside the integrations list.
 */
export default function Loading() {
  return (
    <LoadingRegion className="grid gap-6 xl:grid-cols-2">
      <Panel>
        <SectionTitleSkeleton width="w-32" />
        <div className="grid gap-4">
          <FieldSkeleton label="w-36" />
          <FieldSkeleton label="w-28" />
          <Skeleton className="h-10 w-24 rounded-full" />
        </div>
      </Panel>
      <Panel>
        <SectionTitleSkeleton width="w-28" />
        <div className="grid gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <SkeletonText bar="w-28" />
                <SkeletonText bar="w-56 max-w-full" />
              </div>
              <Skeleton className="h-8 w-28 shrink-0 rounded-full" />
            </div>
          ))}
        </div>
        <SkeletonText className="mt-4 h-4" bar="w-64 max-w-full" />
      </Panel>
    </LoadingRegion>
  );
}
