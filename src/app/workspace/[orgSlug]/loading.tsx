import { Skeleton } from "@/components/ui/skeleton";
import { HeaderSkeleton, SkeletonPage } from "@/components/shared/skeletons";

/** Neutral fallback for workspace pages without their own loading file: sticky header, then one panel (title + rows). */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderSkeleton />
      <div className="rounded-3xl border border-card-border bg-card p-5">
        <Skeleton className="mb-4 h-6 w-40 rounded-lg" />
        <div className="divide-y divide-border/60">
          {["w-56", "w-48", "w-64", "w-40"].map((w, i) => (
            <div key={i} className="flex items-center gap-4 py-3.5">
              <Skeleton className="size-9 shrink-0 rounded-full" />
              <div className="grid min-w-0 flex-1 gap-1.5">
                <Skeleton className={`h-4 max-w-full rounded-md ${w}`} />
                <Skeleton className="h-3 w-32 max-w-full rounded-md" />
              </div>
              <Skeleton className="hidden h-6 w-20 shrink-0 rounded-full sm:block" />
            </div>
          ))}
        </div>
      </div>
    </SkeletonPage>
  );
}
