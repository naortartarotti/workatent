import { Skeleton } from "@/components/ui/skeleton";
import { HeaderSkeleton, SkeletonPage } from "@/components/shared/skeletons";

const PANEL = "rounded-3xl border border-card-border bg-card p-5";

/** Mirrors a report: header, status panel (pill + body), "what you sent" definition list, then the timeline. */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderSkeleton />

      <div className={`${PANEL} grid gap-3`}>
        <Skeleton className="h-6 w-28 rounded-full" />
        <Skeleton className="h-4 w-full max-w-2xl rounded-md" />
        <Skeleton className="h-4 w-2/3 max-w-xl rounded-md" />
      </div>

      <div className={`${PANEL} grid gap-4`}>
        <Skeleton className="h-6 w-36 rounded-lg" />
        <div className="grid gap-3 sm:grid-cols-[160px_minmax(0,1fr)]">
          {["w-40", "w-full", "w-24", "w-48"].map((w, i) => (
            <div key={i} className="contents">
              <Skeleton className="h-4 w-20 rounded-md" />
              <Skeleton className={`h-4 max-w-full rounded-md ${w}`} />
            </div>
          ))}
        </div>
      </div>

      <div className={`${PANEL} grid gap-3`}>
        <Skeleton className="h-6 w-28 rounded-lg" />
        <div className="grid gap-3 border-l border-border pl-4">
          {["w-56", "w-64", "w-48"].map((w, i) => <Skeleton key={i} className={`h-4 max-w-full rounded-md ${w}`} />)}
        </div>
      </div>
    </SkeletonPage>
  );
}
