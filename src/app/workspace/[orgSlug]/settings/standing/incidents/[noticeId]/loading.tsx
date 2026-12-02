import { Panel } from "@/components/shared/card";
import { SkeletonPage } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";
import { BackButtonSkeleton, NoticeSectionSkeleton, ParagraphSkeleton } from "@/features/settings/components/settings-skeletons";

/** Settings › Data incident notice: back button, one panel with heading + sent date, intro, referrals list, what / when / to whom sections, guidance note. */
export default function Loading() {
  return (
    <SkeletonPage>
      <BackButtonSkeleton />
      <Panel className="grid gap-4">
        <div className="grid gap-1.5">
          <Skeleton className="h-6 w-56 max-w-full rounded-lg" />
          <Skeleton className="h-4 w-36 rounded-md opacity-70" />
        </div>
        <ParagraphSkeleton lines={2} />
        <div className="grid gap-1.5">
          <Skeleton className="h-4 w-32 rounded-md" />
          <Skeleton className="h-4 w-60 max-w-full rounded-md" />
          <Skeleton className="h-4 w-52 max-w-full rounded-md" />
        </div>
        <NoticeSectionSkeleton lines={2} />
        <NoticeSectionSkeleton />
        <NoticeSectionSkeleton />
        <Skeleton className="h-12 rounded-2xl opacity-60" />
      </Panel>
    </SkeletonPage>
  );
}
