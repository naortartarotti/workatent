import { Panel } from "@/components/shared/card";
import { HeaderSkeleton, SkeletonPage } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";
import { FieldSkeleton, SectionTitleSkeleton, TablePanelSkeleton } from "@/features/admin/components/admin-skeletons";

/** Commission rules: header, current split bar (3/5) next to the publish form with three % fields (2/5), then the version history table. */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderSkeleton />
      <div className="grid gap-6 xl:grid-cols-5">
        <Panel className="xl:col-span-3">
          <SectionTitleSkeleton />
          <div className="flex h-24 gap-2">
            <Skeleton className="flex-[45_1_0] rounded-2xl" />
            <Skeleton className="flex-[45_1_0] rounded-2xl" />
            <Skeleton className="min-w-24 flex-[10_1_0] rounded-2xl" />
          </div>
          <Skeleton className="mt-4 h-4 w-full max-w-lg rounded-md opacity-70" />
        </Panel>
        <Panel className="xl:col-span-2">
          <SectionTitleSkeleton />
          <div className="grid gap-4">
            <div className="grid grid-cols-3 gap-3">
              <FieldSkeleton />
              <FieldSkeleton />
              <FieldSkeleton />
            </div>
            <Skeleton className="h-10 w-28 rounded-full" />
          </div>
        </Panel>
      </div>
      <TablePanelSkeleton title columns={["text", "text", "muted", "pill"]} rows={4} />
    </SkeletonPage>
  );
}
