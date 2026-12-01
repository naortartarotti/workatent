import { Panel } from "@/components/shared/card";
import { LoadingRegion, PageHeaderSkeleton, SectionTitleSkeleton, SkeletonText } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/** Mirrors a placement: header with status, status line, the three share panels, links row, invoices + ledger. */
export default function Loading() {
  return (
    <LoadingRegion className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <PageHeaderSkeleton eyebrow="w-40" title="w-64" description={false} actions={["w-32"]} />
      <SkeletonText className="-mt-2" bar="w-80 max-w-full" />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Panel key={i}>
            <SkeletonText bar="w-32" />
            <SkeletonText className="mt-2 h-8" bar="w-28" />
            <SkeletonText className="h-4" bar="w-16" />
          </Panel>
        ))}
      </div>
      <Panel className="flex flex-wrap items-center gap-2">
        <Skeleton className="h-10 w-32 rounded-full" />
        <SkeletonText className="ml-auto h-4 w-56 max-w-full" />
      </Panel>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
        <Panel>
          <SectionTitleSkeleton width="w-24" />
          <div className="grid gap-3">
            {Array.from({ length: 2 }).map((_, i) => (
              <Skeleton key={i} className="h-16 rounded-2xl bg-muted/60" />
            ))}
          </div>
        </Panel>
        <Panel>
          <SectionTitleSkeleton width="w-20" />
          <div className="grid gap-1.5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex justify-between gap-3">
                <SkeletonText className="w-32" />
                <SkeletonText className="w-20" />
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </LoadingRegion>
  );
}
