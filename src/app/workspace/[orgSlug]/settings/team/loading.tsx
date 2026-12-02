import { Panel } from "@/components/shared/card";
import { SkeletonPage } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";
import { DescriptionSkeleton, FieldSkeleton, SectionTitleSkeleton } from "@/features/settings/components/settings-skeletons";

/** Settings › Team: the invite panel (email, role, Invite in sm:grid-cols-[1fr_200px_auto]), then the members list (avatar, name + email, role control). */
export default function Loading() {
  return (
    <SkeletonPage>
      <Panel>
        <SectionTitleSkeleton width="w-40" />
        <DescriptionSkeleton className="mb-4" />
        <div className="grid gap-3 sm:grid-cols-[1fr_200px_auto] sm:items-start">
          <FieldSkeleton />
          <FieldSkeleton />
          <Skeleton className="h-10 w-full rounded-full sm:mt-[26px] sm:w-24" />
        </div>
      </Panel>
      <Panel>
        <SectionTitleSkeleton width="w-32" />
        <div className="divide-y divide-border/60">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex flex-wrap items-center gap-3 py-3">
              <Skeleton className="size-9 shrink-0 rounded-full" />
              <div className="grid min-w-0 flex-1 gap-1.5">
                <Skeleton className={i % 2 ? "h-4 w-32 rounded-md" : "h-4 w-40 rounded-md"} />
                <Skeleton className="h-4 w-56 max-w-full rounded-md opacity-70" />
              </div>
              <Skeleton className="h-9 w-32 rounded-xl" />
            </div>
          ))}
        </div>
      </Panel>
    </SkeletonPage>
  );
}
