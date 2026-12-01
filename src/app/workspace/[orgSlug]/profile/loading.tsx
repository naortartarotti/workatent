import { Panel } from "@/components/shared/card";
import { FieldSkeleton, LoadingRegion, PageHeaderSkeleton, SectionTitleSkeleton, SkeletonText } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/** Mirrors Profile: header, the profile panel (avatar + form), the password panel. */
export default function Loading() {
  return (
    <LoadingRegion className="grid gap-6">
      <PageHeaderSkeleton title="w-32" />
      <Panel>
        <div className="mb-6 flex items-center gap-4">
          <Skeleton className="size-14 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1">
            <SkeletonText className="h-7" bar="w-44" />
            <SkeletonText bar="w-56 max-w-full" />
          </div>
        </div>
        <div className="grid max-w-xl gap-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <FieldSkeleton />
            <FieldSkeleton />
          </div>
          <FieldSkeleton label="w-20" />
          <FieldSkeleton label="w-28" />
          <FieldSkeleton label="w-20" />
          <Skeleton className="h-10 w-28 rounded-full" />
        </div>
      </Panel>
      <Panel>
        <SectionTitleSkeleton width="w-32" />
        <div className="grid max-w-xl gap-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <FieldSkeleton label="w-32" />
            <FieldSkeleton label="w-36" />
          </div>
          <Skeleton className="h-10 w-40 rounded-full" />
        </div>
      </Panel>
    </LoadingRegion>
  );
}
