import { Panel } from "@/components/shared/card";
import { LoadingRegion, PageHeaderSkeleton, SegmentedNavSkeleton, SkeletonText } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Mirrors the rules versions page: the top bar (logo, Back, account menu), sticky header, language tabs,
 * the current version (contents column + text panel) and the history list.
 */
export default function Loading() {
  return (
    <LoadingRegion className="min-h-dvh bg-background">
      <div className="border-b border-border/60 bg-sidebar">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <div className="flex items-center gap-3">
            <Skeleton className="h-6 w-10 rounded-full" />
            <Skeleton className="h-11 w-20 rounded-full sm:h-9" />
          </div>
          <Skeleton className="h-11 w-full rounded-2xl sm:w-64" />
        </div>
      </div>
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:px-8">
        <PageHeaderSkeleton title="w-64" />
        <SegmentedNavSkeleton segments={["w-20", "w-24", "w-24"]} />
        <section className="grid gap-4">
          <div className="grid gap-1">
            <SkeletonText className="h-7" bar="w-48" />
            <SkeletonText bar="w-40" />
          </div>
          <Skeleton className="h-[62px] rounded-2xl border border-border/60 bg-transparent lg:hidden" />
          <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
            <div className="hidden gap-2 lg:grid lg:content-start">
              <SkeletonText bar="w-20" />
              {["w-40", "w-32", "w-36", "w-28", "w-40", "w-32"].map((w, i) => (
                <SkeletonText key={i} bar={w} />
              ))}
            </div>
            <div className="grid min-w-0 gap-4">
              <Panel className="grid gap-3 sm:p-6">
                {["w-1/2", "w-full", "w-full", "w-11/12", "w-full", "w-3/4", "w-1/3", "w-full", "w-full", "w-5/6"].map((w, i) => (
                  <SkeletonText key={i} className={i === 0 || i === 6 ? "h-7" : undefined} bar={w} />
                ))}
              </Panel>
              <Skeleton className="h-[62px] rounded-2xl border border-border/60 bg-transparent" />
            </div>
          </div>
        </section>
      </div>
    </LoadingRegion>
  );
}
