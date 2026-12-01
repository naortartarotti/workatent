import { LoadingRegion, PageHeaderSkeleton, SectionPanelSkeleton } from "@/components/shared/skeletons";

/** Mirrors an admin conduct case: header, parties / report / thread (left) beside the decision column. */
export default function Loading() {
  return (
    <LoadingRegion className="grid gap-6">
      <PageHeaderSkeleton title="w-64" actions={["w-28"]} />
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-6">
          <SectionPanelSkeleton title="w-24" lines={3} />
          <SectionPanelSkeleton title="w-24" lines={5} />
          <SectionPanelSkeleton title="w-28" lines={3} />
        </div>
        <div className="grid min-w-0 gap-6">
          <SectionPanelSkeleton title="w-32" lines={4} />
          <SectionPanelSkeleton title="w-28" lines={2} />
        </div>
      </div>
    </LoadingRegion>
  );
}
