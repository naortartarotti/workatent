import { Skeleton } from "@/components/ui/skeleton";
import { HeaderSkeleton, SkeletonPage } from "@/components/shared/skeletons";

const PANEL = "rounded-3xl border border-card-border bg-card p-5";

/**
 * Mirrors a placement: header (eyebrow + status pill) and status line, the fee panel (4 facts), three share
 * cards, the actions bar, then invoices beside the ledger.
 */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderSkeleton eyebrow actions={1} />
      <Skeleton className="-mt-2 h-4 w-80 max-w-full rounded-md" />

      {/* Fee panel */}
      <div className={`${PANEL} grid gap-4`}>
        <Skeleton className="h-6 w-28 rounded-lg" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="grid gap-1.5">
              <Skeleton className="h-3 w-20 rounded-md" />
              <Skeleton className="h-4 w-28 rounded-md" />
              <Skeleton className="h-3 w-24 rounded-md" />
            </div>
          ))}
        </div>
      </div>

      {/* Sourcing / job owner / platform shares */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className={`${PANEL} grid gap-2`}>
            <Skeleton className="h-4 w-36 max-w-full rounded-md" />
            <Skeleton className="h-8 w-32 rounded-xl" />
            <Skeleton className="h-3 w-20 rounded-md" />
          </div>
        ))}
      </div>

      {/* Actions bar */}
      <div className={`${PANEL} flex flex-wrap items-center gap-x-4 gap-y-3`}>
        <Skeleton className="h-9 w-36 rounded-full" />
        <Skeleton className="h-9 w-28 rounded-full" />
        <Skeleton className="h-3 w-56 max-w-full rounded-md sm:ml-auto" />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
        {/* Invoices & evidence */}
        <div className={PANEL}>
          <Skeleton className="mb-3 h-6 w-44 rounded-lg" />
          <div className="grid gap-3">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="grid gap-1.5 rounded-2xl border border-border p-4">
                <Skeleton className="h-4 w-32 rounded-md" />
                <Skeleton className="h-3.5 w-48 max-w-full rounded-md" />
              </div>
            ))}
          </div>
        </div>
        {/* Ledger */}
        <div className={PANEL}>
          <Skeleton className="mb-3 h-6 w-24 rounded-lg" />
          <div className="-mx-5 divide-y divide-border/60 border-y border-border/60">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 px-5 py-3">
                <div className="grid flex-1 gap-1.5">
                  <Skeleton className="h-4 w-28 rounded-md" />
                  <Skeleton className="h-3 w-20 rounded-md" />
                </div>
                <Skeleton className="hidden h-4 w-20 rounded-md sm:block" />
                <Skeleton className="h-4 w-20 rounded-md" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </SkeletonPage>
  );
}
