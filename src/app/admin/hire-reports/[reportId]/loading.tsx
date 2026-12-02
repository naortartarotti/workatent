import { Panel } from "@/components/shared/card";
import { HeaderSkeleton, SkeletonPage } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";
import { FieldSkeleton, SectionTitleSkeleton } from "@/features/admin/components/admin-skeletons";

function Lines({ count, label = false }: { count: number; label?: boolean }) {
  return (
    <div className={label ? "grid gap-x-6 gap-y-3 sm:grid-cols-[12rem_1fr]" : "grid gap-2"}>
      {Array.from({ length: count }).map((_, i) =>
        label ? (
          <div key={i} className="contents">
            <Skeleton className="h-3 w-24 rounded-md opacity-70" />
            <Skeleton className={i % 2 ? "h-4 w-40 max-w-full rounded-md" : "h-4 w-56 max-w-full rounded-md"} />
          </div>
        ) : (
          <Skeleton key={i} className={i % 2 ? "h-4 w-48 max-w-full rounded-md" : "h-4 w-64 max-w-full rounded-md"} />
        ),
      )}
    </div>
  );
}

/**
 * S15 hire report record: back link, header (orgs → orgs, job, status pill), deadline line, then two
 * columns (lg:grid-cols-2) of section panels: facts + coverage, the report, the answer | signals,
 * delivery records, admin fields, authorization check.
 */
export default function Loading() {
  return (
    <SkeletonPage>
      <Skeleton className="h-4 w-32 rounded-md" />
      <HeaderSkeleton actions={1} />
      <div className="-mt-2 flex items-start gap-2">
        <Skeleton className="size-4 rounded-full" />
        <div className="grid gap-1.5">
          <Skeleton className="h-4 w-28 rounded-md" />
          <Skeleton className="h-3 w-48 rounded-md opacity-70" />
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-2">
        <div className="grid min-w-0 gap-6">
          <Panel className="grid gap-4">
            <SectionTitleSkeleton className="mb-0" />
            <Lines count={6} />
            <div className="grid gap-2 rounded-2xl bg-muted/50 p-4">
              <Skeleton className="h-4 w-36 rounded-md" />
              <Lines count={3} />
            </div>
          </Panel>
          <Panel className="grid gap-4">
            <SectionTitleSkeleton className="mb-0" />
            <Lines count={7} label />
          </Panel>
          <Panel className="grid gap-4">
            <SectionTitleSkeleton className="mb-0" />
            <Skeleton className="h-4 w-48 rounded-md" />
            <Skeleton className="h-16 rounded-xl opacity-70" />
          </Panel>
        </div>
        <div className="grid min-w-0 gap-6">
          <Panel className="grid gap-4">
            <SectionTitleSkeleton className="mb-0" />
            <div className="grid gap-2 rounded-2xl border border-border/60 p-3">
              <Skeleton className="h-4 w-32 rounded-md" />
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center justify-between gap-2">
                  <Skeleton className="h-4 w-20 rounded-md opacity-70" />
                  <Skeleton className="h-6 w-24 rounded-full" />
                </div>
              ))}
            </div>
            <Lines count={2} />
          </Panel>
          <Panel className="grid gap-4">
            <SectionTitleSkeleton className="mb-0" />
            <Lines count={2} />
          </Panel>
          <Panel className="grid gap-4">
            <SectionTitleSkeleton className="mb-0" />
            <FieldSkeleton />
            <FieldSkeleton control="textarea" />
            <Skeleton className="h-10 w-28 rounded-full" />
          </Panel>
          <Panel className="grid gap-4">
            <SectionTitleSkeleton className="mb-0" />
            <Lines count={3} />
          </Panel>
        </div>
      </div>
    </SkeletonPage>
  );
}
