import { Panel } from "@/components/shared/card";
import { SkeletonPage, LoadingHeader } from "@/components/shared/skeletons";
import { getT } from "@/i18n/server";
import { Skeleton } from "@/components/ui/skeleton";
import { SectionTitleSkeleton } from "@/features/admin/components/admin-skeletons";

/**
 * Admin overview (admin/page.tsx): header, four KPI tiles, then the 3-column grid of panels
 * (attention queues, marketplace, new orgs, recent activity, flags, duplicate metrics, terms, revenue).
 * Every other admin route has its own loading.tsx.
 */
export default async function Loading() {
  const t = await getT("admin");
  return (
    <SkeletonPage className="gap-8">
      <LoadingHeader title={t("overview.title")} description={t("overview.description")} />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-40 rounded-3xl" />)}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-3">
        <Panel className="xl:col-span-2">
          <SectionTitleSkeleton />
          <div className="grid gap-3 sm:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex flex-col justify-between gap-6 rounded-2xl border border-border p-4">
                <div className="flex items-center justify-between">
                  <Skeleton className="size-10 rounded-full" />
                  <Skeleton className="h-6 w-16 rounded-full" />
                </div>
                <div className="grid gap-2">
                  <Skeleton className="h-9 w-12 rounded-lg" />
                  <Skeleton className="h-4 w-28 rounded-md" />
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel>
          <SectionTitleSkeleton />
          <div className="grid gap-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="size-9 shrink-0 rounded-full" />
                <Skeleton className="h-4 w-28 rounded-md" />
                <Skeleton className="ml-auto h-6 w-10 rounded-md" />
              </div>
            ))}
          </div>
          <Skeleton className="mt-4 h-3 w-full rounded-md opacity-70" />
        </Panel>

        <Panel>
          <SectionTitleSkeleton action />
          <div className="grid gap-3">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="size-9 shrink-0 rounded-xl" />
                <div className="grid min-w-0 flex-1 gap-1.5">
                  <Skeleton className="h-4 w-32 max-w-full rounded-md" />
                  <Skeleton className="h-3 w-24 max-w-full rounded-md opacity-70" />
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel className="xl:col-span-2">
          <SectionTitleSkeleton action />
          <div className="grid gap-2.5">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <div key={i} className="flex items-center gap-2">
                <Skeleton className={i % 2 ? "h-5 w-40 rounded-md" : "h-5 w-32 rounded-md"} />
                <Skeleton className="h-4 w-36 max-w-full rounded-md opacity-70" />
                <Skeleton className="ml-auto h-3 w-12 shrink-0 rounded-md opacity-70" />
              </div>
            ))}
          </div>
        </Panel>

        <Panel>
          <SectionTitleSkeleton />
          <div className="grid gap-3">
            {[0, 1].map((i) => (
              <div key={i} className="flex items-start gap-3">
                <Skeleton className="size-9 shrink-0 rounded-xl" />
                <div className="grid min-w-0 flex-1 gap-1.5">
                  <Skeleton className="h-4 w-32 max-w-full rounded-md" />
                  <Skeleton className="h-3 w-40 max-w-full rounded-md opacity-70" />
                </div>
              </div>
            ))}
          </div>
          <Skeleton className="mt-4 h-3 w-full rounded-md opacity-70" />
        </Panel>

        <Panel className="xl:col-span-2">
          <SectionTitleSkeleton />
          <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
            {Array.from({ length: 11 }).map((_, i) => (
              <div key={i} className="grid min-w-0 gap-1.5">
                <Skeleton className="h-3 w-24 max-w-full rounded-md opacity-70" />
                <Skeleton className="h-6 w-12 rounded-md" />
              </div>
            ))}
          </div>
          <Skeleton className="mt-4 h-3 w-full rounded-md opacity-70" />
        </Panel>

        <Panel>
          <SectionTitleSkeleton />
          <div className="grid gap-3">
            {[0, 1].map((i) => (
              <div key={i} className="grid gap-1.5">
                <Skeleton className="h-3 w-40 max-w-full rounded-md opacity-70" />
                <Skeleton className="h-6 w-12 rounded-md" />
              </div>
            ))}
          </div>
          <Skeleton className="mt-4 h-3 w-full rounded-md opacity-70" />
        </Panel>

        <Panel className="xl:col-span-3">
          <SectionTitleSkeleton />
          <div className="grid gap-2">
            {[0, 1].map((i) => (
              <div key={i} className="flex justify-between gap-4">
                <Skeleton className="h-4 w-10 rounded-md" />
                <Skeleton className="h-4 w-64 max-w-[60%] rounded-md" />
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </SkeletonPage>
  );
}
