import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonPage, LoadingHeader } from "@/components/shared/skeletons";
import { getT } from "@/i18n/server";

/**
 * Mirrors Opportunities: header, the toolbar (four status tabs on the left, group-by + sort toggles on the
 * right), then one card per job: title + count chip + meta line with the share figure, and score-ring
 * candidate rows with the triage + Submit actions.
 */
export default async function Loading() {
  const t = await getT("opportunities");
  return (
    <SkeletonPage>
      <LoadingHeader title={t("title")} description={t("description")} />
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Skeleton className="h-10 w-[26rem] max-w-full rounded-full" />
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex gap-1">
              <Skeleton className="h-8 w-16 rounded-full" />
              <Skeleton className="h-8 w-20 rounded-full" />
            </div>
            <div className="flex gap-1">
              <Skeleton className="h-8 w-14 rounded-full" />
              <Skeleton className="h-8 w-20 rounded-full" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
          {[3, 2, 2].map((rows, g) => (
            <section key={g} className="rounded-3xl border border-border/60 bg-card p-2">
              <header className="flex flex-col gap-2 px-4 pt-3 pb-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                <div className="grid min-w-0 gap-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Skeleton className="h-6 w-52 max-w-full rounded-lg" />
                    <Skeleton className="h-5 w-24 rounded-full" />
                  </div>
                  <Skeleton className="h-4 w-72 max-w-full rounded-md" />
                </div>
                <div className="grid gap-1.5 sm:justify-items-end">
                  <Skeleton className="h-6 w-24 rounded-lg" />
                  <Skeleton className="h-3 w-20 rounded-md" />
                </div>
              </header>
              <div className="grid grid-cols-[minmax(0,1fr)] gap-0.5 border-t border-border/60 pt-1.5">
                {Array.from({ length: rows }).map((_, i) => (
                  <div key={i} className="flex flex-wrap items-center gap-3 rounded-2xl px-3 py-2.5 sm:flex-nowrap">
                    <Skeleton className="size-11 shrink-0 rounded-xl" />
                    <div className="grid min-w-0 flex-1 basis-40 gap-1.5 sm:basis-auto">
                      <Skeleton className="h-4 w-40 max-w-full rounded-md" />
                      <Skeleton className="h-3.5 w-56 max-w-full rounded-md" />
                    </div>
                    <div className="ml-auto flex shrink-0 items-center gap-1">
                      <Skeleton className="size-8 rounded-lg" />
                      <Skeleton className="size-8 rounded-lg" />
                      <Skeleton className="ml-1 h-8 w-20 rounded-full" />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </SkeletonPage>
  );
}
