import { SkeletonPage, LoadingHeader } from "@/components/shared/skeletons";
import { getT } from "@/i18n/server";
import { PaginationSkeleton, SearchFormSkeleton, TablePanelSkeleton } from "@/features/admin/components/admin-skeletons";

/** Users list: header, search + filter select + Apply, the user table (person, organization chips, onboarding pill, joined), pagination. */
export default async function Loading() {
  const t = await getT("admin");
  return (
    <SkeletonPage>
      <LoadingHeader title={t("users.title")} description={t("users.description")} actions={1} />
      <SearchFormSkeleton select />
      <TablePanelSkeleton columns={["person", "chips", "pill", "muted"]} rows={8} />
      <PaginationSkeleton />
    </SkeletonPage>
  );
}
