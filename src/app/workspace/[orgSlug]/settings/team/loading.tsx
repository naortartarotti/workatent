import { Panel } from "@/components/shared/card";
import { FieldSkeleton, LoadingRegion, SectionTitleSkeleton, SkeletonText } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/** Settings › Team body: the invite panel (email, role, Invite) and the members list. */
export default function Loading() {
  return (
    <LoadingRegion className="grid gap-6">
      <Panel>
        <SectionTitleSkeleton width="w-36" />
        <SkeletonText className="mb-4" bar="w-96 max-w-full" />
        <div className="grid gap-3 sm:grid-cols-[1fr_200px_auto] sm:items-start">
          <FieldSkeleton label="w-12" />
          <FieldSkeleton label="w-10" />
          <Skeleton className="h-10 w-24 rounded-full sm:mt-[26px]" />
        </div>
      </Panel>
      <Panel>
        <SectionTitleSkeleton width="w-24" />
        <div className="divide-y divide-border/60">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex flex-wrap items-center gap-3 py-3">
              <Skeleton className="size-9 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1">
                <SkeletonText className="h-6" bar="w-36" />
                <SkeletonText bar="w-48 max-w-full" />
              </div>
              <Skeleton className="h-8 w-28 rounded-full" />
              <SkeletonText className="w-16" />
            </div>
          ))}
        </div>
      </Panel>
    </LoadingRegion>
  );
}
