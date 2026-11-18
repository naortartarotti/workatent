import { Panel } from "@/components/shared/card";
import { SkeletonPage } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";
import { DescriptionSkeleton, SectionTitleSkeleton } from "@/features/settings/components/settings-skeletons";

/**
 * Settings › Network standing: title + description, the current-standing panel (pill + lines),
 * open notices (cards with Open), the history table (cards below md), rules acceptance panel.
 */
export default function Loading() {
  return (
    <SkeletonPage>
      <div>
        <SectionTitleSkeleton width="w-48" />
        <DescriptionSkeleton />
      </div>

      <Panel className="grid gap-3">
        <SectionTitleSkeleton width="w-40" className="mb-0" />
        <Skeleton className="h-6 w-28 rounded-full" />
        <Skeleton className="h-4 w-full max-w-lg rounded-md" />
        <Skeleton className="h-12 rounded-2xl opacity-60" />
      </Panel>

      <div>
        <SectionTitleSkeleton width="w-36" />
        <Panel className="grid gap-3 p-4 sm:flex sm:items-start sm:justify-between">
          <div className="grid gap-1.5">
            <Skeleton className="h-5 w-48 rounded-md" />
            <Skeleton className="h-4 w-40 rounded-md" />
            <Skeleton className="h-4 w-32 rounded-md opacity-70" />
          </div>
          <Skeleton className="h-11 w-full rounded-full sm:h-8 sm:w-20" />
        </Panel>
      </div>

      <div>
        <SectionTitleSkeleton width="w-24" />
        <div className="grid gap-2 md:hidden">
          {[0, 1].map((i) => (
            <Panel key={i} className="grid gap-2 p-4">
              <Skeleton className="h-4 w-24 rounded-md opacity-70" />
              <Skeleton className="h-5 w-36 rounded-md" />
              <Skeleton className="h-6 w-24 rounded-full" />
            </Panel>
          ))}
        </div>
        <Panel className="hidden p-0 md:block">
          <div className="flex gap-4 border-b px-4 py-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex-1">
                <Skeleton className="h-4 w-16 rounded-md opacity-70" />
              </div>
            ))}
          </div>
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-4 border-b px-4 py-3 last:border-0">
              <div className="flex-1"><Skeleton className="h-4 w-24 rounded-md" /></div>
              <div className="flex-1"><Skeleton className="h-4 w-28 rounded-md" /></div>
              <div className="flex-1"><Skeleton className="h-6 w-24 rounded-full" /></div>
              <div className="flex-1"><Skeleton className="h-4 w-12 rounded-md" /></div>
            </div>
          ))}
        </Panel>
      </div>

      <Panel className="grid gap-3">
        <SectionTitleSkeleton width="w-52" className="mb-0" />
        <Skeleton className="h-4 w-full max-w-md rounded-md" />
        <Skeleton className="h-4 w-full max-w-sm rounded-md opacity-70" />
      </Panel>
    </SkeletonPage>
  );
}
