import { Panel } from "@/components/shared/card";
import { SkeletonPage } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/** Settings › Compliance: one panel listing the sections (icon circle, title, description, chevron). */
export default function Loading() {
  return (
    <SkeletonPage>
      <Panel className="p-2 sm:p-3">
        <div className="divide-y divide-border/60">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex min-h-14 items-center gap-3 px-3 py-3">
              <Skeleton className="size-9 shrink-0 rounded-full" />
              <div className="grid min-w-0 flex-1 gap-1.5">
                <Skeleton className="h-4 w-36 rounded-md" />
                <Skeleton className="h-4 w-full max-w-md rounded-md opacity-70" />
              </div>
              <Skeleton className="size-4 shrink-0 rounded-sm" />
            </div>
          ))}
        </div>
      </Panel>
    </SkeletonPage>
  );
}
