import { HeaderSkeleton, SkeletonPage } from "@/components/shared/skeletons";
import { CaseCardSkeleton, PaginationSkeleton } from "@/features/admin/components/admin-skeletons";

/** Rating comments: header, visible/all switch, comment cards, pagination. */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderSkeleton />
      <div className="h-11 w-64 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
      <CaseCardSkeleton />
      <CaseCardSkeleton />
      <CaseCardSkeleton />
      <PaginationSkeleton />
    </SkeletonPage>
  );
}
