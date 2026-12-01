import { Panel } from "@/components/shared/card";
import { FieldSkeleton, LoadingRegion, SectionTitleSkeleton, SkeletonText } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/** Settings › one connector: back link, connector heading, then "what it does" beside the connect panel. */
export default function Loading() {
  return (
    <LoadingRegion className="grid gap-6">
      <SkeletonText bar="w-28" />
      <div className="flex flex-wrap items-start gap-4">
        <Skeleton className="size-14 shrink-0 rounded-2xl" />
        <div className="grid min-w-0 flex-1 gap-1">
          <SkeletonText className="h-7" bar="w-40" />
          <SkeletonText bar="w-96 max-w-full" />
          <div className="mt-1 flex flex-wrap gap-1.5">
            {["w-20", "w-16", "w-24"].map((w, i) => (
              <Skeleton key={i} className={`h-[22px] rounded-full ${w}`} />
            ))}
          </div>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <Panel className="grid content-start gap-5">
          <div className="grid gap-2">
            <SectionTitleSkeleton width="w-32" />
            {["w-64", "w-56", "w-60", "w-48"].map((w, i) => (
              <SkeletonText key={i} bar={`${w} max-w-full`} />
            ))}
          </div>
          <div className="grid gap-2">
            <SectionTitleSkeleton width="w-24" />
            {["w-60", "w-52", "w-56"].map((w, i) => (
              <SkeletonText key={i} bar={`${w} max-w-full`} />
            ))}
          </div>
        </Panel>
        <Panel className="grid content-start gap-4">
          <SectionTitleSkeleton width="w-28" />
          <FieldSkeleton label="w-20" />
          <FieldSkeleton label="w-24" />
          <Skeleton className="h-10 w-32 rounded-full" />
        </Panel>
      </div>
    </LoadingRegion>
  );
}
