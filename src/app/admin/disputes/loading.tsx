import { Panel } from "@/components/shared/card";
import { SkeletonPage } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";
import { CaseCardSkeleton, CasesHeaderSkeleton, SectionTitleSkeleton } from "@/features/admin/components/admin-skeletons";

/** Disputes queue: Cases header + tabs, the All / Placement / Prior presentation / Conduct segmented filter, open case cards (lg:grid-cols-2), then the history panel. */
export default function Loading() {
  return (
    <SkeletonPage>
      <CasesHeaderSkeleton />
      <div className="-mx-1 overflow-hidden px-1">
        <div className="inline-flex gap-1 rounded-full border border-border bg-card p-1">
          {["w-12", "w-24", "w-36", "w-20"].map((w, i) => (
            <div key={i} className="flex h-8 items-center gap-2 px-3">
              <Skeleton className={`h-4 rounded-md ${w}`} />
              <Skeleton className="h-4 w-5 rounded-full" />
            </div>
          ))}
        </div>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <CaseCardSkeleton footer="button" />
        <CaseCardSkeleton footer="button" />
        <CaseCardSkeleton footer="buttons" />
        <CaseCardSkeleton footer="buttons" />
      </div>
      <Panel>
        <SectionTitleSkeleton />
        <div className="grid gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="grid gap-2 rounded-2xl border border-border p-4">
              <Skeleton className="h-5 w-24 rounded-full" />
              <Skeleton className="h-4 w-56 max-w-full rounded-md" />
              <Skeleton className="h-4 w-full max-w-md rounded-md opacity-70" />
            </div>
          ))}
        </div>
      </Panel>
    </SkeletonPage>
  );
}
