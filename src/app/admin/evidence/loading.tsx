import { SkeletonPage } from "@/components/shared/skeletons";
import { CaseCardSkeleton, CasesHeaderSkeleton, TablePanelSkeleton } from "@/features/admin/components/admin-skeletons";

/** Evidence queue: Cases header + tabs, pending evidence cards with review buttons (lg:grid-cols-2), then the reviewed history table. */
export default function Loading() {
  return (
    <SkeletonPage>
      <CasesHeaderSkeleton />
      <div className="grid gap-3 lg:grid-cols-2">
        {[0, 1, 2, 3].map((i) => <CaseCardSkeleton key={i} footer="buttons" />)}
      </div>
      <TablePanelSkeleton title columns={["text", "muted", "num", "muted", "pill"]} rows={5} />
    </SkeletonPage>
  );
}
