import { Panel } from "@/components/shared/card";
import { ListRowSkeleton, LoadingRegion, PageHeaderSkeleton } from "@/components/shared/skeletons";

/** Fallback for workspace routes without their own loading.tsx: page header + one list panel. */
export default function Loading() {
  return (
    <LoadingRegion className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <PageHeaderSkeleton />
      <Panel className="divide-y divide-border/60 p-0">
        {Array.from({ length: 5 }).map((_, i) => (
          <ListRowSkeleton key={i} />
        ))}
      </Panel>
    </LoadingRegion>
  );
}
