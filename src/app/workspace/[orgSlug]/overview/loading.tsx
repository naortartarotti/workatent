import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonPage, LoadingHeader } from "@/components/shared/skeletons";
import { getT } from "@/i18n/server";

const PANEL = "rounded-3xl border border-card-border bg-card";

/** Mirrors the Overview: sticky header, attention queue panel, best matches list, then pipeline chart + earned tile. */
export default async function Loading() {
  const t = await getT("overview");
  return (
    <SkeletonPage className="gap-8">
      <LoadingHeader description={t("subtitle")} />

      {/* Attention queue: title + icon-chip rows with status pill and action button. */}
      <div className={`${PANEL} p-2 sm:p-3`}>
        <div className="px-3 pb-1 pt-2">
          <Skeleton className="h-6 w-44 rounded-lg" />
        </div>
        <div className="divide-y divide-border/60">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex min-h-14 items-center gap-3 px-3 py-3">
              <Skeleton className="size-9 shrink-0 rounded-full" />
              <div className="grid min-w-0 flex-1 gap-1.5">
                <Skeleton className="h-4 w-64 max-w-full rounded-md" />
                <Skeleton className="h-3.5 w-48 max-w-full rounded-md" />
              </div>
              <Skeleton className="hidden h-6 w-20 shrink-0 rounded-full md:block" />
              <Skeleton className="hidden h-8 w-28 shrink-0 rounded-full sm:block" />
            </div>
          ))}
        </div>
      </div>

      {/* Best matches: heading + "view all", then score rows. */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <Skeleton className="h-6 w-40 rounded-lg" />
          <Skeleton className="h-4 w-16 rounded-md" />
        </div>
        <div className={`${PANEL} p-2 sm:p-3`}>
          <div className="divide-y divide-border/60">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 px-3 py-2.5 sm:gap-4">
                <Skeleton className="size-11 shrink-0 rounded-xl" />
                <div className="grid min-w-0 flex-1 gap-1.5">
                  <Skeleton className="h-4 w-48 max-w-full rounded-md" />
                  <Skeleton className="h-3.5 w-36 max-w-full rounded-md" />
                </div>
                <div className="hidden flex-1 gap-1.5 md:flex">
                  <Skeleton className="h-5 w-14 rounded-full" />
                  <Skeleton className="h-5 w-16 rounded-full" />
                  <Skeleton className="h-5 w-12 rounded-full" />
                </div>
                <Skeleton className="h-4 w-16 shrink-0 rounded-md" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Pipeline chart (title, side toggle, big total, stage bars) + earned tile. */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className={`${PANEL} flex flex-col gap-5 p-6`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="grid gap-1.5">
              <Skeleton className="h-6 w-36 rounded-lg" />
              <Skeleton className="h-4 w-56 max-w-full rounded-md" />
            </div>
            <Skeleton className="h-9 w-44 rounded-full" />
          </div>
          <div className="flex items-baseline gap-3">
            <Skeleton className="h-12 w-20 rounded-xl" />
            <Skeleton className="h-4 w-32 rounded-md" />
          </div>
          <div className="grid gap-3">
            {["w-4/5", "w-3/5", "w-2/5", "w-1/4", "w-1/6"].map((w, i) => (
              <div key={i} className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-3 sm:grid-cols-[7.5rem_minmax(0,1fr)]">
                <Skeleton className="h-4 w-20 rounded-md" />
                <div className="flex h-8 items-center border-l border-border">
                  <Skeleton className={`h-5 rounded-l-none rounded-r-[4px] ${w}`} />
                </div>
              </div>
            ))}
          </div>
          <Skeleton className="h-4 w-36 rounded-md" />
        </div>
        <div className="flex h-full items-center gap-3 rounded-3xl bg-muted/60 px-5 py-4 lg:flex-col lg:items-start lg:justify-between lg:p-6">
          <Skeleton className="size-9 shrink-0 rounded-full" />
          <div className="grid min-w-0 flex-1 gap-2 lg:flex-none">
            <Skeleton className="h-4 w-28 rounded-md" />
            <Skeleton className="h-8 w-36 rounded-xl" />
          </div>
        </div>
      </div>
    </SkeletonPage>
  );
}
