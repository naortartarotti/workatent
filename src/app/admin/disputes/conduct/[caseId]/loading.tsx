import { Panel } from "@/components/shared/card";
import { HeaderSkeleton, SkeletonPage } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";
import { FieldSkeleton, SectionTitleSkeleton } from "@/features/admin/components/admin-skeletons";

function Paragraph({ lines = 3 }: { lines?: number }) {
  return (
    <div className="grid gap-1.5">
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className={i === lines - 1 ? "h-4 w-2/3 rounded-md" : "h-4 w-full rounded-md"} />
      ))}
    </div>
  );
}

/**
 * S13 conduct case: back button, header with state pill, then the record (parties, report, notice,
 * org history) beside the sticky actions panel (lg:grid-cols-[1.6fr_1fr]).
 */
export default function Loading() {
  return (
    <SkeletonPage>
      <Skeleton className="-ml-1 h-9 w-36 rounded-full" />
      <HeaderSkeleton actions={1} />
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-6">
          <Panel className="grid gap-3">
            <SectionTitleSkeleton className="mb-0" />
            <div className="grid gap-2 sm:grid-cols-[180px_minmax(0,1fr)]">
              {[0, 1, 2].map((i) => (
                <div key={i} className="contents">
                  <Skeleton className="h-4 w-24 rounded-md opacity-70" />
                  <Skeleton className="h-4 w-48 max-w-full rounded-md" />
                </div>
              ))}
            </div>
            <Skeleton className="h-8 rounded-2xl opacity-60" />
          </Panel>
          <Panel className="grid gap-3">
            <SectionTitleSkeleton className="mb-0" />
            <Skeleton className="h-4 w-32 rounded-md opacity-70" />
            <Paragraph lines={4} />
            <Skeleton className="h-4 w-40 rounded-md" />
            <div className="flex items-center gap-3 rounded-2xl border border-border/60 p-2.5">
              <Skeleton className="size-4 shrink-0 rounded-sm" />
              <div className="grid min-w-0 flex-1 gap-1.5">
                <Skeleton className="h-4 w-40 max-w-full rounded-md" />
                <Skeleton className="h-3 w-28 rounded-md opacity-70" />
              </div>
              <Skeleton className="h-8 w-24 shrink-0 rounded-full" />
            </div>
          </Panel>
          <Panel className="grid gap-3">
            <SectionTitleSkeleton action className="mb-0" />
            <Skeleton className="h-4 w-48 rounded-md opacity-70" />
            <Paragraph lines={3} />
          </Panel>
          <Panel className="grid gap-2">
            <SectionTitleSkeleton className="mb-0" />
            <Skeleton className="h-4 w-56 max-w-full rounded-md opacity-70" />
          </Panel>
        </div>
        <aside className="lg:sticky lg:top-24">
          <Panel className="grid gap-4">
            <Skeleton className="h-5 w-24 rounded-md" />
            <FieldSkeleton />
            <FieldSkeleton control="textarea" />
            <div className="flex flex-wrap gap-2">
              <Skeleton className="h-10 w-32 rounded-full" />
              <Skeleton className="h-10 w-28 rounded-full" />
            </div>
            <div className="grid gap-3 border-t border-border/60 pt-4">
              <Skeleton className="h-5 w-28 rounded-md" />
              <FieldSkeleton />
              <Skeleton className="h-10 w-32 rounded-full" />
            </div>
          </Panel>
        </aside>
      </div>
    </SkeletonPage>
  );
}
