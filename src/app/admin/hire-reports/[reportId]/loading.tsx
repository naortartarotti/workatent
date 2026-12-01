import { LoadingRegion, PageHeaderSkeleton, SectionPanelSkeleton, SkeletonText } from "@/components/shared/skeletons";
import { Panel } from "@/components/shared/card";

/** Mirrors an admin hire report: header, the summary panel, then evidence (left) beside the decision (right). */
export default function Loading() {
  return (
    <LoadingRegion className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <PageHeaderSkeleton title="w-64" actions={["w-28"]} />
      <Panel className="grid gap-1">
        <SkeletonText bar="w-80 max-w-full" />
        <SkeletonText bar="w-64 max-w-full" />
      </Panel>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-2">
        <div className="grid min-w-0 gap-6">
          <SectionPanelSkeleton title="w-36" lines={4} />
          <SectionPanelSkeleton title="w-28" lines={3} />
        </div>
        <SectionPanelSkeleton title="w-32" lines={5} />
      </div>
    </LoadingRegion>
  );
}
