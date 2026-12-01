import { Panel } from "@/components/shared/card";
import { LoadingRegion, PageHeaderSkeleton, SectionPanelSkeleton, SkeletonText } from "@/components/shared/skeletons";

/** Mirrors an admin referral: header with status, the facts grid, auth check, effective terms beside history. */
export default function Loading() {
  return (
    <LoadingRegion className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <PageHeaderSkeleton title="w-56" description="w-64" actions={["w-28"]} />
      <Panel className="p-6">
        <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i}>
              <SkeletonText className="h-4" bar="w-20" />
              <SkeletonText className="mt-0.5" bar="w-28" />
            </div>
          ))}
        </div>
      </Panel>
      <SectionPanelSkeleton title="w-40" lines={2} className="grid gap-4 p-6" />
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-2">
        <SectionPanelSkeleton title="w-32" lines={4} className="p-6" />
        <SectionPanelSkeleton title="w-24" lines={4} className="p-6" />
      </div>
    </LoadingRegion>
  );
}
