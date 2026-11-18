import { Skeleton } from "@/components/ui/skeleton";
import { HeaderSkeleton, SkeletonPage } from "@/components/shared/skeletons";

const PANEL = "rounded-3xl border border-card-border bg-card shadow-card";

function TextLines() {
  return (
    <div className="grid gap-2">
      <Skeleton className="h-4 w-full rounded-md" />
      <Skeleton className="h-4 w-11/12 rounded-md" />
      <Skeleton className="h-4 w-3/5 rounded-md" />
    </div>
  );
}

/**
 * Mirrors the referral composer (review a match): header with Report a problem, then the
 * [1fr | 380px] split: preview toggle, share-chips card, intro card (cover + avatar + name + facts), About,
 * Skills, Experience and Details on the left; "Submitting for" job card (facts, score, reasons) and the
 * submit card (authorization choices) on the right; then the sticky action bar.
 */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderSkeleton actions={1} />
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)]">
        {/* Candidate profile */}
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
          <Skeleton className="h-11 w-64 max-w-full rounded-3xl" />

          <div className={`${PANEL} grid gap-3 p-5`}>
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <Skeleton className="h-5 w-44 rounded-md" />
              <Skeleton className="h-4 w-24 rounded-md" />
            </div>
            <div className="grid gap-3">
              {[4, 3, 3].map((n, g) => (
                <div key={g} className="grid gap-1.5 sm:grid-cols-[7rem_minmax(0,1fr)] sm:items-start sm:gap-3">
                  <Skeleton className="h-3 w-16 rounded-md sm:mt-1.5" />
                  <div className="flex flex-wrap gap-1.5">
                    {Array.from({ length: n }).map((_, i) => <Skeleton key={i} className="h-8 w-24 rounded-full" />)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={`${PANEL} overflow-hidden`}>
            <div className="h-24 bg-muted/60 sm:h-28" />
            <div className="px-6 pb-6">
              <Skeleton className="-mt-12 size-24 rounded-full ring-4 ring-card" />
              <Skeleton className="mt-4 h-7 w-52 max-w-full rounded-lg" />
              <Skeleton className="mt-2 h-4 w-64 max-w-full rounded-md" />
              <div className="mt-4 flex flex-wrap gap-2">
                {["w-28", "w-24", "w-32", "w-20"].map((w, i) => <Skeleton key={i} className={`h-7 ${w} rounded-full`} />)}
              </div>
            </div>
          </div>

          <div className={`${PANEL} p-6`}>
            <Skeleton className="mb-4 h-6 w-24 rounded-lg" />
            <TextLines />
          </div>

          <div className={`${PANEL} p-6`}>
            <Skeleton className="mb-4 h-6 w-20 rounded-lg" />
            <div className="flex flex-wrap gap-1.5">
              {["w-16", "w-20", "w-14", "w-24", "w-16", "w-20"].map((w, i) => <Skeleton key={i} className={`h-6 ${w} rounded-full`} />)}
            </div>
          </div>

          <div className={`${PANEL} p-6`}>
            <Skeleton className="mb-4 h-6 w-28 rounded-lg" />
            <div className="grid gap-4">
              {Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className="flex gap-3">
                  <Skeleton className="size-11 shrink-0 rounded-xl" />
                  <div className="grid min-w-0 flex-1 gap-1.5">
                    <Skeleton className="h-4 w-40 max-w-full rounded-md" />
                    <Skeleton className="h-4 w-28 rounded-md" />
                    <Skeleton className="h-3.5 w-36 rounded-md" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Job + submission */}
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
          <div className={`${PANEL} p-6`}>
            <Skeleton className="h-3 w-28 rounded-md" />
            <div className="mt-3 flex items-start gap-3">
              <Skeleton className="size-12 shrink-0 rounded-2xl" />
              <div className="grid min-w-0 flex-1 gap-1.5">
                <Skeleton className="h-5 w-44 max-w-full rounded-md" />
                <Skeleton className="h-4 w-36 max-w-full rounded-md" />
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {["w-24", "w-20", "w-24", "w-16"].map((w, i) => <Skeleton key={i} className={`h-6 ${w} rounded-full`} />)}
            </div>
            <div className="mt-5 border-t border-border/60 pt-5">
              <div className="flex items-center gap-3">
                <Skeleton className="size-12 shrink-0 rounded-full" />
                <div className="grid gap-1.5">
                  <Skeleton className="h-4 w-16 rounded-md" />
                  <Skeleton className="h-5 w-20 rounded-full" />
                </div>
              </div>
              <div className="mt-4 grid gap-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex gap-2">
                    <Skeleton className="size-4 shrink-0 rounded-full" />
                    <Skeleton className="h-4 w-48 max-w-full rounded-md" />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className={`${PANEL} grid gap-5 p-6`}>
            <Skeleton className="h-6 w-48 max-w-full rounded-lg" />
            <div className="grid gap-3">
              <div className="grid gap-1.5">
                <Skeleton className="h-4 w-32 rounded-md" />
                <Skeleton className="h-3 w-full rounded-md" />
              </div>
              <div className="grid gap-2">
                <Skeleton className="h-16 rounded-2xl" />
                <Skeleton className="h-16 rounded-2xl" />
              </div>
            </div>
            <div className="grid gap-2 border-t border-border/60 pt-5">
              <Skeleton className="h-4 w-full rounded-md" />
              <Skeleton className="h-4 w-20 rounded-md" />
            </div>
          </div>
        </div>

        {/* Sticky action bar */}
        <div className="col-span-full -mx-4 flex flex-col gap-3 border-t border-border/60 px-4 py-3 sm:-mx-8 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:mx-0 lg:rounded-3xl lg:border lg:bg-card lg:px-6 lg:py-4">
          <div className="grid gap-1.5">
            <Skeleton className="h-4 w-64 max-w-full rounded-md" />
            <Skeleton className="h-3 w-48 max-w-full rounded-md" />
          </div>
          <Skeleton className="h-10 w-full rounded-full sm:w-40" />
        </div>
      </div>
    </SkeletonPage>
  );
}
