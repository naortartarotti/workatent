import { Panel } from "@/components/shared/card";
import { FieldSkeleton, LoadingRegion, PageHeaderSkeleton } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/** Mirrors Admin › Referral terms: header, then the lookup form panel. */
export default function Loading() {
  return (
    <LoadingRegion className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <PageHeaderSkeleton title="w-40" />
      <Panel className="p-6">
        <div className="grid gap-3 sm:max-w-xl">
          <FieldSkeleton label="w-28" />
          <Skeleton className="h-10 w-28 rounded-full" />
        </div>
      </Panel>
    </LoadingRegion>
  );
}
