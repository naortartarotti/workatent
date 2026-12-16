import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonPage, LoadingHeader } from "@/components/shared/skeletons";
import { getT } from "@/i18n/server";

const CHIPS = ["w-14", "w-20", "w-16"];

/**
 * Mirrors Candidates: header with Import CSV + Add candidate, the search + status filter row, then the
 * table panel (candidate, seniority, skills, updated, status) with avatar rows.
 */
export default async function Loading() {
  const t = await getT("candidates");
  return (
    <SkeletonPage>
      <LoadingHeader title={t("title")} description={t("list.description")} actions={2} />
      <div className="flex flex-col gap-2 sm:flex-row">
        <Skeleton className="h-10 flex-1 rounded-xl" />
        <Skeleton className="h-10 w-full rounded-xl sm:w-56" />
      </div>
      <div className="overflow-hidden rounded-3xl border border-card-border bg-card shadow-card">
        <div className="hidden items-center gap-6 border-b border-border px-5 py-3.5 sm:flex">
          <Skeleton className="h-3.5 w-20 rounded-md" />
          <div className="flex-1" />
          <Skeleton className="h-3.5 w-16 rounded-md" />
          <Skeleton className="h-3.5 w-36 rounded-md" />
          <Skeleton className="h-3.5 w-16 rounded-md" />
          <Skeleton className="h-3.5 w-16 rounded-md" />
        </div>
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="grid gap-3 border-b border-border/60 px-5 py-4 last:border-0 sm:flex sm:items-center sm:gap-6">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <Skeleton className="size-10 shrink-0 rounded-full" />
              <div className="grid min-w-0 flex-1 gap-1.5">
                <Skeleton className="h-4 w-44 max-w-full rounded-md" />
                <Skeleton className="h-3.5 w-56 max-w-full rounded-md" />
              </div>
            </div>
            <Skeleton className="hidden h-4 w-16 rounded-md sm:block" />
            <div className="flex w-36 gap-1.5">
              {CHIPS.map((w, c) => <Skeleton key={c} className={`h-6 ${w} rounded-full`} />)}
            </div>
            <Skeleton className="hidden h-4 w-16 rounded-md sm:block" />
            <Skeleton className="h-6 w-20 shrink-0 rounded-full sm:justify-self-end" />
          </div>
        ))}
      </div>
    </SkeletonPage>
  );
}
