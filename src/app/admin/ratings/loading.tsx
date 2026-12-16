import { SkeletonPage, LoadingHeader } from "@/components/shared/skeletons";
import { getT } from "@/i18n/server";
import { CaseCardSkeleton, PaginationSkeleton } from "@/features/admin/components/admin-skeletons";

/** Rating comments: header, visible/all switch, comment cards, pagination. */
export default async function Loading() {
  const t = await getT("ratings");
  return (
    <SkeletonPage>
      <LoadingHeader title={t("admin.title")} description={t("admin.description")} />
      <div className="h-11 w-64 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
      <CaseCardSkeleton />
      <CaseCardSkeleton />
      <CaseCardSkeleton />
      <PaginationSkeleton />
    </SkeletonPage>
  );
}
