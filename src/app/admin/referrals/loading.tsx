import { Panel } from "@/components/shared/card";
import { HeaderSkeleton, SkeletonPage } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/** Referral terms lookup: header, then one panel with the label, ID input, hint and Find button. */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderSkeleton />
      <Panel className="p-6">
        <div className="grid gap-3 sm:max-w-xl">
          <Skeleton className="h-4 w-48 rounded-md" />
          <Skeleton className="h-10 rounded-xl" />
          <Skeleton className="h-3 w-72 max-w-full rounded-md opacity-70" />
          <Skeleton className="h-11 w-full rounded-full sm:h-10 sm:w-28" />
        </div>
      </Panel>
    </SkeletonPage>
  );
}
