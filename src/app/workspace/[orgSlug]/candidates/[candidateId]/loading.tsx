import { Panel } from "@/components/shared/card";
import { InfoRowSkeleton, LoadingRegion, PageHeaderSkeleton, SectionTitleSkeleton, SegmentedNavSkeleton, SkeletonText } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Mirrors a candidate: back button + header with Edit/status, the sticky profile card (cover, photo,
 * contact, location, skills, owner) beside the four stats, the tabs and the Profile tab panels.
 */
export default function Loading() {
  return (
    <LoadingRegion className="grid gap-6">
      <PageHeaderSkeleton leading="icon" eyebrow="w-20" title="w-48" description={false} actions={["w-24", "w-32"]} />
      <div className="grid items-start gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
        <Panel className="overflow-hidden p-0 lg:sticky lg:top-28">
          <Skeleton className="h-24 rounded-none" />
          <div className="grid gap-6 px-6 pb-6">
            <div className="-mt-14">
              <Skeleton className="size-28 rounded-[1.75rem] ring-4 ring-card" />
              <SkeletonText className="mt-4 h-8" bar="w-48" />
              <SkeletonText className="mt-1 h-[22px]" bar="w-56 max-w-full" />
            </div>
            <div className="grid gap-3.5">
              <SkeletonText className="h-4" bar="w-20" />
              <InfoRowSkeleton value="w-44" />
              <InfoRowSkeleton value="w-28" />
              <InfoRowSkeleton value="w-36" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              {Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className="rounded-2xl border border-border/60 p-3">
                  <SkeletonText className="h-4" bar="w-14" />
                  <SkeletonText className="mt-0.5" bar="w-20" />
                </div>
              ))}
            </div>
            <div className="grid gap-4">
              <div>
                <SkeletonText className="mb-2 h-4" bar="w-14" />
                <div className="flex flex-wrap gap-1.5">
                  {["w-16", "w-20", "w-14", "w-24", "w-16"].map((w, i) => (
                    <Skeleton key={i} className={`h-6 rounded-full ${w}`} />
                  ))}
                </div>
              </div>
            </div>
            <SkeletonText className="border-t border-border/60 pt-4 h-[37px]" bar="w-40" />
            <Skeleton className="h-10 w-full rounded-full" />
          </div>
        </Panel>
        <div className="grid min-w-0 content-start gap-6">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="min-w-0 rounded-3xl border border-border/60 bg-card p-5">
                <SkeletonText className="h-7" bar="w-16" />
                <SkeletonText className="mt-1" bar="w-24" />
              </div>
            ))}
          </div>
          <SegmentedNavSkeleton segments={["w-20", "w-28", "w-24", "w-24", "w-20"]} />
          <div className="grid gap-6">
            <Panel className="p-6">
              <SectionTitleSkeleton width="w-24" />
              <div className="grid gap-2">
                <SkeletonText bar="w-full" />
                <SkeletonText bar="w-full" />
                <SkeletonText bar="w-3/4" />
              </div>
            </Panel>
            <Panel className="p-6">
              <SectionTitleSkeleton width="w-40" />
              <div className="grid gap-5 sm:grid-cols-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <InfoRowSkeleton key={i} />
                ))}
              </div>
            </Panel>
          </div>
        </div>
      </div>
    </LoadingRegion>
  );
}
