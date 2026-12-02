import { Skeleton } from "@/components/ui/skeleton";
import { HeaderSkeleton, SkeletonPage } from "@/components/shared/skeletons";

const PANEL = "rounded-3xl border border-card-border bg-card p-6 shadow-card";

function DetailRow() {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <Skeleton className="size-9 shrink-0 rounded-xl" />
      <div className="grid min-w-0 flex-1 gap-1.5">
        <Skeleton className="h-3 w-16 rounded-md" />
        <Skeleton className="h-4 w-28 max-w-full rounded-md" />
      </div>
    </div>
  );
}

/**
 * Mirrors a job record: header (status + Pipeline / Edit / status actions), four big KPI tiles and the
 * matching banner, then the 1.5fr / 1fr split: submitted referrals (stage counts + rows) and description
 * on the left; the role (skills + detail rows), referral terms and partner visibility on the right.
 */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderSkeleton actions={3} />

      <section className="grid gap-3">
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4 [&>*]:min-w-0">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex min-h-40 flex-col justify-between rounded-3xl border border-border/60 bg-card p-6">
              <div className="grid gap-1.5">
                <Skeleton className="h-4 w-28 max-w-full rounded-md" />
                <Skeleton className="h-3 w-20 max-w-full rounded-md" />
              </div>
              <div className="flex items-end justify-between gap-3">
                <Skeleton className="h-9 w-14 rounded-lg" />
                <Skeleton className="size-11 shrink-0 rounded-full" />
              </div>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-border/60 bg-card px-4 py-3">
          <Skeleton className="size-9 shrink-0 rounded-full" />
          <Skeleton className="h-4 w-96 max-w-full flex-1 rounded-md sm:flex-none" />
        </div>
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6">
          <div className={PANEL}>
            <div className="mb-3 flex items-center justify-between gap-3">
              <Skeleton className="h-6 w-44 rounded-lg" />
              <Skeleton className="h-6 w-8 rounded-full" />
            </div>
            <div className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-5">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="grid gap-2 rounded-2xl bg-muted/60 px-3.5 py-3">
                  <Skeleton className="h-3 w-16 max-w-full rounded-md" />
                  <Skeleton className="h-7 w-8 rounded-md" />
                </div>
              ))}
            </div>
            <div className="mt-4 grid gap-0.5">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 py-2.5">
                  <Skeleton className="size-10 shrink-0 rounded-full" />
                  <div className="grid min-w-0 flex-1 gap-1.5">
                    <Skeleton className="h-4 w-40 max-w-full rounded-md" />
                    <Skeleton className="h-3 w-20 rounded-md" />
                  </div>
                  <Skeleton className="h-6 w-20 shrink-0 rounded-full" />
                </div>
              ))}
            </div>
          </div>

          <div className={PANEL}>
            <Skeleton className="mb-4 h-6 w-32 rounded-lg" />
            <div className="grid gap-2">
              <Skeleton className="h-4 w-full rounded-md" />
              <Skeleton className="h-4 w-full rounded-md" />
              <Skeleton className="h-4 w-11/12 rounded-md" />
              <Skeleton className="h-4 w-3/5 rounded-md" />
            </div>
          </div>
        </div>

        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6">
          <div className={`${PANEL} grid gap-6`}>
            <Skeleton className="h-6 w-24 rounded-lg" />
            <div className="-mt-3 grid gap-2">
              <Skeleton className="h-3 w-16 rounded-md" />
              <div className="flex flex-wrap gap-1.5">
                {["w-16", "w-20", "w-14", "w-24"].map((w, i) => <Skeleton key={i} className={`h-6 ${w} rounded-full`} />)}
              </div>
            </div>
            <div className="grid gap-x-4 gap-y-4 border-t border-border/60 pt-5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {Array.from({ length: 6 }).map((_, i) => <DetailRow key={i} />)}
            </div>
          </div>

          <div className={PANEL}>
            <div className="mb-4 flex items-center justify-between gap-3">
              <Skeleton className="h-6 w-32 rounded-lg" />
              <Skeleton className="h-8 w-24 rounded-full" />
            </div>
            <div className="grid gap-3">
              <Skeleton className="h-4 w-full rounded-md" />
              <Skeleton className="h-4 w-4/5 rounded-md" />
              <Skeleton className="h-16 rounded-2xl" />
            </div>
          </div>

          <div className={PANEL}>
            <Skeleton className="mb-4 h-6 w-40 rounded-lg" />
            <div className="grid gap-1">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 py-1.5">
                  <Skeleton className="size-6 shrink-0 rounded-full" />
                  <Skeleton className="h-4 w-40 max-w-full rounded-md" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </SkeletonPage>
  );
}
