import { FormPanelsSkeleton, LoadingRegion, PageHeaderSkeleton } from "@/components/shared/skeletons";

/** Mirrors Admin › New conduct case: header, then the form panel. */
export default function Loading() {
  return (
    <LoadingRegion className="grid gap-6">
      <PageHeaderSkeleton title="w-56" />
      <FormPanelsSkeleton panels={[6]} />
    </LoadingRegion>
  );
}
