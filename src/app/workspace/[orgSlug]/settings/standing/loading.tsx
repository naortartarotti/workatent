import { Panel } from "@/components/shared/card";
import { LoadingRegion, SectionTitleSkeleton, SkeletonText } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Settings › Network standing body (the settings header and tabs stay on screen): heading, current
 * standing panel, open notices, history.
 */
export default function Loading() {
  return (
    <LoadingRegion className="grid gap-6">
      <div className="grid gap-1">
        <SkeletonText className="h-7" bar="w-48" />
        <SkeletonText bar="w-96 max-w-full" />
      </div>
      <Panel className="grid gap-3">
        <SectionTitleSkeleton width="w-36" />
        <Skeleton className="h-8 w-36 rounded-full" />
        <SkeletonText bar="w-80 max-w-full" />
        <Skeleton className="h-[62px] rounded-2xl border border-border/60 bg-transparent" />
      </Panel>
      {["w-32", "w-24"].map((w, i) => (
        <section key={i} className="grid gap-3">
          <SkeletonText className="h-7" bar={w} />
          <Panel className="flex items-center gap-3">
            <Skeleton className="size-4 shrink-0 rounded-full" />
            <SkeletonText className="flex-1" bar="w-64 max-w-full" />
          </Panel>
        </section>
      ))}
    </LoadingRegion>
  );
}
