import { Panel } from "@/components/shared/card";
import { LoadingRegion, PageHeaderSkeleton, SkeletonText, TableSkeleton } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/** Mirrors Admin › Evidence: header, the pending review cards (two columns), the history table. */
export default function Loading() {
  return (
    <LoadingRegion className="grid gap-6">
      <PageHeaderSkeleton title="w-36" />
      <div className="grid gap-3 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <Panel key={i} className="grid h-full gap-3">
            <SkeletonText className="h-6" bar="w-48" />
            <SkeletonText bar="w-64 max-w-full" />
            <div className="flex gap-2">
              <Skeleton className="h-8 w-24 rounded-full" />
              <Skeleton className="h-8 w-24 rounded-full" />
            </div>
          </Panel>
        ))}
      </div>
      <TableSkeleton
        title="w-24"
        rows={5}
        minWidth="min-w-[640px]"
        cellPadding="py-3"
        columns={[
          { head: "w-16", cell: "w-32" },
          { head: "w-20", cell: "w-40" },
          { head: "w-14", kind: "pill" },
          { head: "w-12", cell: "w-20" },
        ]}
      />
    </LoadingRegion>
  );
}
