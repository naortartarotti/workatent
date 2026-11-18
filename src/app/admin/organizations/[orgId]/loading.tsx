import { Panel } from "@/components/shared/card";
import { HeaderSkeleton, SkeletonPage } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";
import { SectionTitleSkeleton, TablePanelSkeleton } from "@/features/admin/components/admin-skeletons";

/**
 * Organization record: header with avatar, back eyebrow and status pills; Details + Activity panels
 * (xl: 2 of 3 columns); then the members and placements tables.
 */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderSkeleton leading eyebrow actions={1} />
      <div className="grid gap-6 xl:grid-cols-3">
        <Panel>
          <SectionTitleSkeleton />
          <div className="grid gap-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex justify-between gap-4">
                <Skeleton className="h-4 w-20 rounded-md opacity-70" />
                <Skeleton className="h-4 w-24 rounded-md" />
              </div>
            ))}
          </div>
        </Panel>
        <Panel>
          <SectionTitleSkeleton />
          <div className="grid gap-2">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center gap-2">
                <Skeleton className={i % 2 ? "h-5 w-36 rounded-md" : "h-5 w-28 rounded-md"} />
                <Skeleton className="h-3 w-24 rounded-md opacity-70" />
              </div>
            ))}
          </div>
          <Skeleton className="mt-3 h-4 w-14 rounded-md" />
        </Panel>
      </div>
      <TablePanelSkeleton title columns={["stack", "muted", "muted", "pill"]} rows={4} />
      <TablePanelSkeleton title columns={["text", "muted", "num", "muted", "text"]} rows={3} />
    </SkeletonPage>
  );
}
