import { Panel } from "@/components/shared/card";
import { LoadingRegion, PageHeaderSkeleton, SkeletonText } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/** Mirrors Notifications: header, then one divided panel row per notification (dot, title, body, time). */
export default function Loading() {
  return (
    <LoadingRegion className="grid gap-6">
      <PageHeaderSkeleton title="w-44" />
      <Panel className="divide-y divide-border/60 p-0">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="flex w-full items-start gap-3 px-5 py-4">
            <Skeleton className="mt-1.5 size-2 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1">
              <SkeletonText className="h-6" bar="w-64 max-w-full" />
              <SkeletonText bar="w-96 max-w-full" />
            </div>
            <SkeletonText className="h-4 w-12 shrink-0" />
          </div>
        ))}
      </Panel>
    </LoadingRegion>
  );
}
