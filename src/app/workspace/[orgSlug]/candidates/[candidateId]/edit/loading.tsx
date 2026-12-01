import { FormPanelsSkeleton, LoadingRegion, PageHeaderSkeleton } from "@/components/shared/skeletons";

/** Mirrors Edit candidate: header, then the candidate form panels. */
export default function Loading() {
  return (
    <LoadingRegion className="grid gap-6">
      <PageHeaderSkeleton title="w-64" />
      <FormPanelsSkeleton panels={[4, 4, 2]} />
    </LoadingRegion>
  );
}
