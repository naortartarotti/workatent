import { Panel } from "@/components/shared/card";
import { FormPanelsSkeleton, LoadingRegion, PageHeaderSkeleton, SkeletonText } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/** Mirrors New candidate: header, the form beside the 380px résumé-import card (above the form on phones). */
export default function Loading() {
  return (
    <LoadingRegion className="grid gap-6">
      <PageHeaderSkeleton title="w-48" />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <div className="lg:sticky lg:top-6 lg:order-last">
          <Panel className="relative grid gap-5 overflow-hidden p-6">
            <SkeletonText className="h-7" bar="w-44" />
            <SkeletonText bar="w-64 max-w-full" />
            <Skeleton className="h-32 rounded-2xl" />
          </Panel>
        </div>
        <FormPanelsSkeleton panels={[4, 4, 2]} />
      </div>
    </LoadingRegion>
  );
}
