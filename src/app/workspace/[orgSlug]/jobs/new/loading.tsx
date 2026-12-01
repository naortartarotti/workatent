import { Panel } from "@/components/shared/card";
import { FormPanelsSkeleton, LoadingRegion, PageHeaderSkeleton, SkeletonText } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/** Mirrors New job: header, the job-description import card, then the job form panels. */
export default function Loading() {
  return (
    <LoadingRegion className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <PageHeaderSkeleton title="w-36" />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
        <Panel className="relative grid grid-cols-[minmax(0,1fr)] gap-5 overflow-hidden p-6">
          <SkeletonText className="h-7" bar="w-48" />
          <SkeletonText bar="w-80 max-w-full" />
          <Skeleton className="h-24 rounded-2xl" />
        </Panel>
        <FormPanelsSkeleton panels={[4, 6, 2]} />
      </div>
    </LoadingRegion>
  );
}
