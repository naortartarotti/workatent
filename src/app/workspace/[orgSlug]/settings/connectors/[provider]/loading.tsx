import { Panel } from "@/components/shared/card";
import { SkeletonPage } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";
import { FieldSkeleton, SectionTitleSkeleton } from "@/features/settings/components/settings-skeletons";

/**
 * Settings › Connector detail: back link, the connector tile + name + description + entity chips,
 * then "what it does / steps" next to the connect panel (lg:grid-cols-[1fr_1.3fr]).
 */
export default function Loading() {
  return (
    <SkeletonPage>
      <Skeleton className="h-4 w-28 rounded-md" />
      <div className="flex flex-wrap items-start gap-4">
        <Skeleton className="size-14 shrink-0 rounded-2xl" />
        <div className="grid min-w-0 flex-1 gap-1.5">
          <Skeleton className="h-7 w-40 rounded-lg" />
          <Skeleton className="h-4 w-full max-w-md rounded-md opacity-70" />
          <div className="mt-1 flex gap-1.5">
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-5 w-12 rounded-full" />
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <Panel className="grid content-start gap-5">
          <div className="grid gap-2">
            <SectionTitleSkeleton width="w-32" className="mb-1" />
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex gap-2">
                <Skeleton className="size-4 shrink-0 rounded-full" />
                <Skeleton className="h-4 w-full max-w-xs rounded-md" />
              </div>
            ))}
          </div>
          <div className="grid gap-2">
            <SectionTitleSkeleton width="w-28" className="mb-1" />
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="size-6 shrink-0 rounded-full" />
                <Skeleton className="h-4 w-full max-w-sm rounded-md" />
              </div>
            ))}
          </div>
          <Skeleton className="h-14 rounded-2xl opacity-70" />
        </Panel>
        <Panel className="grid content-start gap-4">
          <SectionTitleSkeleton width="w-36" className="mb-0" />
          <FieldSkeleton hint />
          <FieldSkeleton />
          <Skeleton className="h-10 w-32 rounded-full" />
        </Panel>
      </div>
    </SkeletonPage>
  );
}
