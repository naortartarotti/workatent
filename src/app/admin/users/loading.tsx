import { HeaderSkeleton, SkeletonPage } from "@/components/shared/skeletons";
import { PaginationSkeleton, SearchFormSkeleton, TablePanelSkeleton } from "@/features/admin/components/admin-skeletons";

/** Users list: header, search + filter select + Apply, the user table (person, organization chips, onboarding pill, joined), pagination. */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderSkeleton />
      <SearchFormSkeleton select />
      <TablePanelSkeleton columns={["person", "chips", "pill", "muted"]} rows={8} />
      <PaginationSkeleton />
    </SkeletonPage>
  );
}
