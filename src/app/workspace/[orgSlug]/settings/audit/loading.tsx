import { Panel } from "@/components/shared/card";
import { SkeletonPage } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";
import { SectionTitleSkeleton } from "@/features/settings/components/settings-skeletons";

const WIDTHS = ["w-28", "w-36", "w-24", "w-32"];

/** Settings › Audit log: title, the filter search row, the 4-column event table (when, actor, action + code, entity), pagination. */
export default function Loading() {
  return (
    <SkeletonPage className="gap-0">
      <SectionTitleSkeleton width="w-32" />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <Skeleton className="h-10 flex-1 rounded-xl" />
        <Skeleton className="h-10 w-full rounded-full sm:w-24" />
      </div>
      <Panel className="overflow-x-auto p-0">
        <div className="min-w-[640px]">
          <div className="flex gap-4 border-b border-border px-5 py-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex-1">
                <Skeleton className="h-4 w-16 rounded-md opacity-70" />
              </div>
            ))}
          </div>
          {Array.from({ length: 10 }).map((_, r) => (
            <div key={r} className="flex items-center gap-4 border-b border-border/60 px-5 py-3 last:border-0">
              <div className="flex-1">
                <Skeleton className="h-4 w-32 rounded-md opacity-70" />
              </div>
              <div className="flex-1">
                <Skeleton className={`h-4 rounded-md ${WIDTHS[r % 4]}`} />
              </div>
              <div className="grid flex-1 gap-1">
                <Skeleton className={`h-4 rounded-md ${WIDTHS[(r + 1) % 4]}`} />
                <Skeleton className="h-3 w-28 rounded-md opacity-70" />
              </div>
              <div className="flex-1">
                <Skeleton className="h-4 w-20 rounded-md opacity-70" />
              </div>
            </div>
          ))}
        </div>
      </Panel>
      <div className="mt-4 flex items-center justify-between">
        <Skeleton className="h-4 w-36 rounded-md" />
        <Skeleton className="h-8 w-20 rounded-full" />
      </div>
    </SkeletonPage>
  );
}
