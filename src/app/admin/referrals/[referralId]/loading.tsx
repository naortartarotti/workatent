import { Panel } from "@/components/shared/card";
import { HeaderSkeleton, SkeletonPage } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";
import { FieldSkeleton, SectionTitleSkeleton } from "@/features/admin/components/admin-skeletons";

/**
 * Referral terms record: back link, header with status pill, the 4-column facts panel, effective terms
 * next to the history timeline (lg:grid-cols-2), then the amendment form panel.
 */
export default function Loading() {
  return (
    <SkeletonPage>
      <Skeleton className="h-4 w-32 rounded-md" />
      <HeaderSkeleton actions={1} />

      <Panel className="p-6">
        <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="grid min-w-0 gap-1.5">
              <Skeleton className="h-3 w-20 rounded-md opacity-70" />
              <Skeleton className={i % 3 ? "h-4 w-28 max-w-full rounded-md" : "h-4 w-36 max-w-full rounded-md"} />
            </div>
          ))}
        </div>
      </Panel>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-2">
        <Panel className="p-6">
          <SectionTitleSkeleton />
          <Skeleton className="-mt-1 mb-4 h-3 w-40 rounded-md opacity-70" />
          <div className="grid gap-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex justify-between gap-4">
                <Skeleton className="h-4 w-28 rounded-md opacity-70" />
                <Skeleton className="h-4 w-24 rounded-md" />
              </div>
            ))}
          </div>
        </Panel>
        <Panel className="p-6">
          <SectionTitleSkeleton />
          <div className="grid gap-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="grid gap-1.5 border-l-2 border-border pl-3">
                <Skeleton className="h-4 w-56 max-w-full rounded-md" />
                <Skeleton className="h-3 w-full max-w-xs rounded-md opacity-70" />
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 rounded-3xl border border-border/60 bg-card p-6">
        <SectionTitleSkeleton />
        <div className="grid gap-4 sm:grid-cols-2">
          <FieldSkeleton />
          <FieldSkeleton />
          <FieldSkeleton />
          <FieldSkeleton />
        </div>
        <FieldSkeleton control="textarea" />
        <Skeleton className="h-10 w-36 justify-self-end rounded-full" />
      </div>
    </SkeletonPage>
  );
}
