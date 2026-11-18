import { Panel } from "@/components/shared/card";
import { SkeletonPage } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";
import { BackButtonSkeleton, NoticeSectionSkeleton, ParagraphSkeleton, SectionTitleSkeleton } from "@/features/settings/components/settings-skeletons";

/** Settings › Standing case: back button, the notice as sent (meta line, heading, intro, rules / alleged / when / evidence sections, deadline), then the respond panel. */
export default function Loading() {
  return (
    <SkeletonPage>
      <BackButtonSkeleton />
      <Panel className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Skeleton className="h-4 w-48 rounded-md opacity-70" />
          <Skeleton className="h-3 w-40 rounded-md opacity-70" />
        </div>
        <Skeleton className="h-6 w-64 max-w-full rounded-lg" />
        <ParagraphSkeleton lines={2} />
        <NoticeSectionSkeleton lines={2} />
        <NoticeSectionSkeleton lines={3} />
        <NoticeSectionSkeleton />
        <NoticeSectionSkeleton lines={2} />
        <Skeleton className="h-4 w-72 max-w-full rounded-md" />
        <Skeleton className="h-12 rounded-2xl opacity-60" />
      </Panel>
      <Panel className="grid gap-4">
        <SectionTitleSkeleton width="w-32" className="mb-0" />
        <div className="flex items-start gap-2">
          <Skeleton className="size-4 shrink-0 rounded-full" />
          <div className="grid gap-1.5">
            <Skeleton className="h-4 w-28 rounded-md" />
            <Skeleton className="h-3 w-48 rounded-md opacity-70" />
          </div>
        </div>
        <div className="grid gap-1.5">
          <Skeleton className="h-4 w-28 rounded-md" />
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-3 w-64 max-w-full rounded-md opacity-70" />
        </div>
        <Skeleton className="h-10 w-36 rounded-full" />
      </Panel>
    </SkeletonPage>
  );
}
