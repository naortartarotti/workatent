import { HeaderSkeleton, SkeletonPage } from "@/components/shared/skeletons";
import { PaginationSkeleton, SearchFormSkeleton, TablePanelSkeleton } from "@/features/admin/components/admin-skeletons";

/** Organizations list: header, search + status select + Apply, the org table (name, type, members, region, created, status), pagination. */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderSkeleton />
      <SearchFormSkeleton select />
      <TablePanelSkeleton columns={["org", "muted", "num", "muted", "muted", "pill"]} rows={8} />
      <PaginationSkeleton />
    </SkeletonPage>
  );
}
