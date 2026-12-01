import { FormPanelsSkeleton, LoadingRegion, PageHeaderSkeleton } from "@/components/shared/skeletons";

/** Mirrors Admin › Edit rules version: header, then the version form. */
export default function Loading() {
  return (
    <LoadingRegion className="grid gap-6">
      <PageHeaderSkeleton title="w-52" />
      <FormPanelsSkeleton panels={[4, 2]} />
    </LoadingRegion>
  );
}
