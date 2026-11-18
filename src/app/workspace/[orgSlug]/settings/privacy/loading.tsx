import { Panel } from "@/components/shared/card";
import { SkeletonPage } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";
import { DescriptionSkeleton, FieldSkeleton, SectionTitleSkeleton } from "@/features/settings/components/settings-skeletons";

/** Settings › Privacy requests: the log-a-request form panel next to the requests list (xl:grid-cols-[1fr_1.2fr]). */
export default function Loading() {
  return (
    <SkeletonPage className="xl:grid-cols-[1fr_1.2fr]">
      <Panel>
        <SectionTitleSkeleton />
        <DescriptionSkeleton className="mb-4" />
        <div className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FieldSkeleton />
            <FieldSkeleton />
          </div>
          <FieldSkeleton hint />
          <FieldSkeleton control="textarea" />
          <Skeleton className="h-10 w-32 rounded-full" />
        </div>
      </Panel>
      <Panel>
        <SectionTitleSkeleton width="w-36" />
        <div className="divide-y divide-border/60">
          {[0, 1, 2].map((i) => (
            <div key={i} className="grid gap-2 py-3">
              <div className="flex items-center justify-between gap-2">
                <Skeleton className="h-5 w-56 max-w-[70%] rounded-md" />
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
              <Skeleton className="h-4 w-40 rounded-md opacity-70" />
              {i < 2 ? (
                <div className="flex gap-2">
                  <Skeleton className="h-8 w-24 rounded-full" />
                  <Skeleton className="h-8 w-24 rounded-full" />
                </div>
              ) : null}
            </div>
          ))}
        </div>
      </Panel>
    </SkeletonPage>
  );
}
