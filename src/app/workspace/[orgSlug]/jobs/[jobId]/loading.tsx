import { Panel } from "@/components/shared/card";
import { InfoRowSkeleton, KpiTileSkeleton, LoadingRegion, PageHeaderSkeleton, SectionTitleSkeleton, SkeletonText } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Mirrors a job: header with status + actions, the four KPI tiles, the visibility banner, then
 * pipeline/referrals and description (left) beside requirements/details and fee terms (right).
 */
export default function Loading() {
  return (
    <LoadingRegion className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <PageHeaderSkeleton title="w-64" description="w-80" actions={["w-24", "w-28", "w-24", "w-28"]} />
      <section className="grid gap-3">
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4 [&>*]:min-w-0">
          {Array.from({ length: 4 }).map((_, i) => (
            <KpiTileSkeleton key={i} />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-border/60 bg-card px-4 py-3">
          <Skeleton className="size-9 shrink-0 rounded-full" />
          <SkeletonText className="min-w-0 flex-1" bar="w-96 max-w-full" />
        </div>
      </section>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6">
          <Panel className="p-6">
            <SectionTitleSkeleton width="w-32" />
            <div className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-[76px] rounded-2xl bg-muted/60" />
              ))}
            </div>
            <div className="-mx-2 mt-4 grid gap-0.5">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 rounded-2xl px-2 py-2.5">
                  <Skeleton className="size-10 shrink-0 rounded-full" />
                  <div className="min-w-0 flex-1">
                    <SkeletonText className="h-6" bar="w-40" />
                    <SkeletonText className="h-4" bar="w-20" />
                  </div>
                </div>
              ))}
            </div>
          </Panel>
          <Panel className="p-6">
            <SectionTitleSkeleton width="w-28" />
            <div className="grid gap-2">
              {["w-full", "w-full", "w-11/12", "w-full", "w-2/3"].map((w, i) => (
                <SkeletonText key={i} bar={w} />
              ))}
            </div>
          </Panel>
        </div>
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6">
          <Panel className="grid gap-6 p-6">
            <SectionTitleSkeleton width="w-32" />
            <div className="-mt-3 grid gap-2">
              <SkeletonText className="h-4" bar="w-16" />
              <div className="flex flex-wrap gap-1.5">
                {["w-16", "w-20", "w-14", "w-24"].map((w, i) => (
                  <Skeleton key={i} className={`h-6 rounded-full ${w}`} />
                ))}
              </div>
            </div>
            <div className="grid gap-x-4 gap-y-4 border-t border-border/60 pt-5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <InfoRowSkeleton key={i} value="w-24" />
              ))}
            </div>
          </Panel>
          <Panel className="p-6">
            <SectionTitleSkeleton width="w-28" action="w-24" />
            <div className="grid gap-3">
              <SkeletonText className="h-4" bar="w-40" />
              <Skeleton className="h-16 rounded-2xl bg-muted/40" />
            </div>
          </Panel>
        </div>
      </div>
    </LoadingRegion>
  );
}
