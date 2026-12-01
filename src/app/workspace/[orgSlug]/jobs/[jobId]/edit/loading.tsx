import { FormPanelsSkeleton, LoadingRegion, PageHeaderSkeleton } from "@/components/shared/skeletons";

/** Mirrors Edit job: header, then the job form panels. */
export default function Loading() {
  return (
    <LoadingRegion className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <PageHeaderSkeleton title="w-64" />
      <FormPanelsSkeleton panels={[4, 6, 2]} />
    </LoadingRegion>
  );
}
