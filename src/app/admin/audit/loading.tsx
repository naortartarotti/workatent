import { SkeletonPage, LoadingHeader } from "@/components/shared/skeletons";
import { getT } from "@/i18n/server";
import { PaginationSkeleton, SearchFormSkeleton, TablePanelSkeleton } from "@/features/admin/components/admin-skeletons";

/** Platform audit log: header, action search + Apply, the event table (when, action code, actor, organization, entity), pagination. */
export default async function Loading() {
  const t = await getT("admin");
  return (
    <SkeletonPage>
      <LoadingHeader title={t("audit.title")} description={t("audit.description")} />
      <SearchFormSkeleton />
      <TablePanelSkeleton columns={["muted", "code", "stack", "text", "muted"]} rows={10} />
      <PaginationSkeleton />
    </SkeletonPage>
  );
}
