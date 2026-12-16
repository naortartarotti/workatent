import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonPage, LoadingHeader } from "@/components/shared/skeletons";
import { getT } from "@/i18n/server";

/** Mirrors Reports: header, then one card per report (category, "about" line · status pill + open button). */
export default async function Loading() {
  const t = await getT("network");
  return (
    <SkeletonPage>
      <LoadingHeader title={t("reports.title")} description={t("reports.description")} />
      <div className="grid gap-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="grid gap-3 rounded-3xl border border-card-border bg-card p-4 sm:flex sm:items-center sm:justify-between">
            <div className="grid min-w-0 gap-1.5">
              <Skeleton className="h-5 w-48 max-w-full rounded-lg" />
              <Skeleton className="h-4 w-64 max-w-full rounded-md" />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Skeleton className="h-6 w-24 rounded-full" />
              <Skeleton className="h-11 w-20 rounded-full sm:h-9" />
            </div>
          </div>
        ))}
      </div>
    </SkeletonPage>
  );
}
