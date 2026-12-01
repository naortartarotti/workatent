import { Panel } from "@/components/shared/card";
import { KpiTileSkeleton, LoadingRegion, PageHeaderSkeleton, SectionPanelSkeleton, SectionTitleSkeleton } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/** Mirrors the admin overview: header, four KPI tiles, the attention queue beside the marketplace panel. */
export default function Loading() {
  return (
    <LoadingRegion className="grid grid-cols-[minmax(0,1fr)] gap-8">
      <PageHeaderSkeleton title="w-40" />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <KpiTileSkeleton key={i} />
        ))}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-3">
        <Panel className="xl:col-span-2">
          <SectionTitleSkeleton width="w-44" />
          <div className="grid gap-3 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-32 rounded-2xl" />
            ))}
          </div>
        </Panel>
        <SectionPanelSkeleton title="w-32" lines={4} />
      </div>
    </LoadingRegion>
  );
}
