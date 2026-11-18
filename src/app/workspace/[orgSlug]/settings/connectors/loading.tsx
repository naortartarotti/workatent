import { SkeletonPage } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";
import { DescriptionSkeleton, SectionTitleSkeleton } from "@/features/settings/components/settings-skeletons";

/** Settings › Connectors: title + description, the gallery search and category pills, then connector cards (sm:2, xl:3 columns). */
export default function Loading() {
  return (
    <SkeletonPage>
      <div>
        <SectionTitleSkeleton width="w-36" />
        <DescriptionSkeleton />
      </div>
      <div className="grid gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <Skeleton className="h-10 w-full rounded-xl sm:w-72" />
          <div className="flex flex-wrap gap-2">
            {["w-12", "w-14", "w-20", "w-24", "w-16"].map((w, i) => <Skeleton key={i} className={`h-8 rounded-full ${w}`} />)}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex gap-4 rounded-3xl border border-border bg-card p-4">
              <Skeleton className="size-11 shrink-0 rounded-2xl" />
              <div className="grid min-w-0 flex-1 content-start gap-1.5">
                <Skeleton className="h-5 w-28 rounded-md" />
                <Skeleton className="h-4 w-full rounded-md opacity-70" />
                <Skeleton className="h-4 w-2/3 rounded-md opacity-70" />
                <div className="mt-1 flex gap-1.5">
                  <Skeleton className="h-5 w-20 rounded-full" />
                  {i % 2 === 0 ? <Skeleton className="h-5 w-12 rounded-full" /> : null}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </SkeletonPage>
  );
}
