import { Panel } from "@/components/shared/card";
import { SkeletonPage } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";
import { FieldSkeleton, SectionTitleSkeleton } from "@/features/settings/components/settings-skeletons";

/**
 * Settings › Organization (below the layout's header + tabs): the max-w-2xl panel with name and
 * currency fields and Save, then the delete-organization zone.
 */
export default function Loading() {
  return (
    <SkeletonPage>
      <Panel className="max-w-2xl">
        <SectionTitleSkeleton />
        <div className="grid max-w-lg gap-4">
          <FieldSkeleton />
          <FieldSkeleton hint />
          <Skeleton className="h-10 w-24 rounded-full" />
        </div>
      </Panel>
      <div className="rounded-3xl border border-danger/40 bg-card p-5">
        <Skeleton className="h-6 w-48 rounded-lg" />
        <Skeleton className="mt-2 h-4 w-full max-w-2xl rounded-md opacity-70" />
        <Skeleton className="mt-4 h-10 w-44 rounded-full" />
      </div>
    </SkeletonPage>
  );
}
