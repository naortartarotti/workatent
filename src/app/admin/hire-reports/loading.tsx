import { Panel } from "@/components/shared/card";
import { LoadingRegion, PageHeaderSkeleton, SectionTitleSkeleton } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/** Mirrors Admin › Hire reports: header, then the decide / waiting / tasks sections of report cards. */
export default function Loading() {
  return (
    <LoadingRegion className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <PageHeaderSkeleton title="w-44" />
      {["w-32", "w-40", "w-28"].map((w, i) => (
        <Panel key={i}>
          <SectionTitleSkeleton width={w} />
          <div className="grid gap-3 lg:grid-cols-2">
            <Skeleton className="h-28 rounded-2xl" />
            <Skeleton className="h-28 rounded-2xl" />
          </div>
        </Panel>
      ))}
    </LoadingRegion>
  );
}
