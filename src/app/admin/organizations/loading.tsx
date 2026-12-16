import { SkeletonPage, LoadingHeader } from "@/components/shared/skeletons";
import { getT } from "@/i18n/server";
import { PaginationSkeleton, SearchFormSkeleton, TablePanelSkeleton } from "@/features/admin/components/admin-skeletons";

/** Organizations list: header, search + status select + Apply, the org table (name, type, members, region, created, status), pagination. */
export default async function Loading() {
  const t = await getT("admin");
  return (
    <SkeletonPage>
      <LoadingHeader title={t("orgs.title")} description={t("orgs.description")} />
      <SearchFormSkeleton select />
      <TablePanelSkeleton columns={["org", "muted", "num", "muted", "muted", "pill"]} rows={8} />
      <PaginationSkeleton />
    </SkeletonPage>
  );
}
