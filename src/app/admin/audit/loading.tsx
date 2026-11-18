import { HeaderSkeleton, SkeletonPage } from "@/components/shared/skeletons";
import { PaginationSkeleton, SearchFormSkeleton, TablePanelSkeleton } from "@/features/admin/components/admin-skeletons";

/** Platform audit log: header, action search + Apply, the event table (when, action code, actor, organization, entity), pagination. */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderSkeleton />
      <SearchFormSkeleton />
      <TablePanelSkeleton columns={["muted", "code", "stack", "text", "muted"]} rows={10} />
      <PaginationSkeleton />
    </SkeletonPage>
  );
}
