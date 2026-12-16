import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonPage, LoadingHeader } from "@/components/shared/skeletons";
import { getT } from "@/i18n/server";

/**
 * Mirrors Referrals (Received / Sent): header, segmented tabs, the bucket pills + sort toolbar, search,
 * then one card per job (eyebrow + title + meta header, score-ring candidate rows).
 */
export default async function Loading() {
  const t = await getT("referrals");
  return (
    <SkeletonPage>
      <LoadingHeader title={t("title")} />
      <Skeleton className="h-11 w-80 max-w-full rounded-full" />
      <div className="grid gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <Skeleton className="h-10 w-72 max-w-full rounded-full" />
          <div className="ml-auto hidden gap-1 sm:flex">
            <Skeleton className="h-8 w-20 rounded-full" />
            <Skeleton className="h-8 w-20 rounded-full" />
          </div>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Skeleton className="h-10 flex-1 rounded-xl" />
          <Skeleton className="h-10 w-full rounded-xl sm:w-24" />
        </div>
        <div className="grid gap-3">
          {[3, 2].map((rows, g) => (
            <div key={g} className="overflow-hidden rounded-3xl border border-border/60 bg-card">
              <div className="flex items-center justify-between gap-4 border-b border-border/60 px-5 py-3.5">
                <div className="grid min-w-0 gap-1.5">
                  <Skeleton className="h-3 w-28 rounded-md" />
                  <Skeleton className="h-5 w-56 max-w-full rounded-lg" />
                  <Skeleton className="h-3 w-24 rounded-md" />
                </div>
                <Skeleton className="h-4 w-20 shrink-0 rounded-md" />
              </div>
              <div className="divide-y divide-border/50">
                {Array.from({ length: rows }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3 px-4 py-3">
                    <Skeleton className="size-11 shrink-0 rounded-xl" />
                    <div className="grid min-w-0 flex-1 gap-1.5">
                      <Skeleton className="h-4 w-44 max-w-full rounded-md" />
                      <div className="flex flex-wrap gap-1.5">
                        <Skeleton className="h-5 w-16 rounded-full" />
                        <Skeleton className="h-5 w-20 rounded-full" />
                        <Skeleton className="h-5 w-14 rounded-full" />
                      </div>
                    </div>
                    <Skeleton className="hidden h-6 w-20 shrink-0 rounded-full sm:block" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </SkeletonPage>
  );
}
