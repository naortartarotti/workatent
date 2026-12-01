import { Panel } from "@/components/shared/card";
import { LoadingRegion, PageHeaderSkeleton, SectionTitleSkeleton, SkeletonText } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Mirrors a referral: header (score ring, direction eyebrow, status), the five-stage progress panel,
 * the actions bar, then candidate profile + messages (left) beside fit, terms and timeline (right).
 */
export default function Loading() {
  return (
    <LoadingRegion className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <PageHeaderSkeleton leading="avatar" eyebrow="w-56" title="w-48" description="w-72" actions={["w-28", "w-36"]} />
      <section className="grid gap-3">
        <Panel className="p-6">
          <div className="grid grid-cols-5 gap-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="min-w-0">
                <Skeleton className="h-1.5 rounded-full" />
                <div className="mt-3 flex items-center gap-1.5">
                  <Skeleton className="size-4 shrink-0 rounded-full" />
                  <SkeletonText className="min-w-0 flex-1" bar="w-16 max-w-full" />
                </div>
              </div>
            ))}
          </div>
        </Panel>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-border/60 bg-card px-4 py-3">
          <SkeletonText className="min-w-0 flex-1" bar="w-64 max-w-full" />
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <Skeleton className="h-10 w-28 rounded-full" />
            <Skeleton className="h-10 w-32 rounded-full" />
          </div>
        </div>
      </section>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6">
          <Panel className="grid gap-6 p-6">
            <SectionTitleSkeleton width="w-36" action="w-36" />
            <div className="grid grid-cols-2 gap-y-4 sm:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i}>
                  <SkeletonText className="h-4" bar="w-16" />
                  <SkeletonText className="mt-0.5" bar="w-20" />
                </div>
              ))}
            </div>
            <div className="grid gap-6 border-t border-border/60 pt-6 sm:grid-cols-[1.4fr_1fr]">
              <div className="grid content-start gap-2">
                <SkeletonText className="h-4" bar="w-20" />
                {["w-full", "w-full", "w-4/5"].map((w, i) => (
                  <SkeletonText key={i} bar={w} />
                ))}
              </div>
              <div className="grid content-start gap-2">
                <SkeletonText className="h-4" bar="w-16" />
                <div className="flex flex-wrap gap-1.5">
                  {["w-16", "w-20", "w-14"].map((w, i) => (
                    <Skeleton key={i} className={`h-6 rounded-full ${w}`} />
                  ))}
                </div>
              </div>
            </div>
          </Panel>
          <Panel className="p-6">
            <SectionTitleSkeleton width="w-28" />
            <Skeleton className="h-32 rounded-2xl bg-muted/50" />
          </Panel>
        </div>
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6">
          <Panel className="p-6">
            <SectionTitleSkeleton width="w-24" />
            <div className="grid gap-1.5">
              {["w-56", "w-48", "w-52"].map((w, i) => (
                <SkeletonText key={i} bar={`${w} max-w-full`} />
              ))}
            </div>
          </Panel>
          <Panel className="p-6">
            <SectionTitleSkeleton width="w-28" />
            <Skeleton className="h-20 rounded-2xl bg-muted/40" />
          </Panel>
          <Panel className="p-6">
            <SectionTitleSkeleton width="w-24" />
            <div className="grid gap-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="grid gap-1">
                  <SkeletonText bar="w-40" />
                  <SkeletonText className="h-4" bar="w-20" />
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </div>
    </LoadingRegion>
  );
}
