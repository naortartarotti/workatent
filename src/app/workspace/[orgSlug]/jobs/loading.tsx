import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonPage, LoadingHeader } from "@/components/shared/skeletons";
import { getT } from "@/i18n/server";

/**
 * Mirrors Jobs: header with New job, the search + status + Apply row, then one card per job
 * (title + meta line on the left; partners chip, updated time and status pill on the right).
 */
export default async function Loading() {
  const t = await getT("jobs");
  return (
    <SkeletonPage>
      <LoadingHeader title={t("title")} description={t("description")} actions={1} />
      <div className="flex flex-col gap-2 sm:flex-row">
        <Skeleton className="h-10 flex-1 rounded-xl" />
        <Skeleton className="h-10 w-full rounded-xl sm:w-48" />
        <Skeleton className="h-10 w-full rounded-full sm:w-20" />
      </div>
      <div className="grid gap-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex flex-col gap-3 rounded-3xl border border-card-border bg-card p-5 shadow-card sm:flex-row sm:items-center">
            <div className="grid min-w-0 flex-1 gap-1.5">
              <Skeleton className="h-5 w-56 max-w-full rounded-md" />
              <Skeleton className="h-4 w-80 max-w-full rounded-md" />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Skeleton className="h-6 w-28 rounded-full" />
              <Skeleton className="h-4 w-16 rounded-md" />
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </SkeletonPage>
  );
}
