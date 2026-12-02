import { Panel } from "@/components/shared/card";
import { SkeletonPage } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";
import { CasesHeaderSkeleton } from "@/features/admin/components/admin-skeletons";

function ReportCard() {
  return (
    <div className="grid gap-2 rounded-2xl border border-border p-4">
      <Skeleton className="h-6 w-28 rounded-full" />
      <Skeleton className="h-5 w-48 max-w-full rounded-md" />
      <Skeleton className="h-4 w-56 max-w-full rounded-md opacity-70" />
      <Skeleton className="h-4 w-32 rounded-md opacity-70" />
      <Skeleton className="h-4 w-40 rounded-md" />
      <Skeleton className="h-3 w-24 rounded-md" />
    </div>
  );
}

/** S14 hire reports: Cases header + tabs, then the section panels (title + count chip, cards in lg:grid-cols-2). */
export default function Loading() {
  return (
    <SkeletonPage>
      <CasesHeaderSkeleton />
      {[2, 2, 1].map((cards, i) => (
        <Panel key={i}>
          <div className="mb-3 flex items-center gap-2">
            <Skeleton className="h-6 w-40 rounded-lg" />
            <Skeleton className="h-5 w-7 rounded-full" />
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {Array.from({ length: cards }).map((_, j) => <ReportCard key={j} />)}
          </div>
        </Panel>
      ))}
    </SkeletonPage>
  );
}
