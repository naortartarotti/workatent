import { Panel } from "@/components/shared/card";
import { LoadingRegion, PageHeaderSkeleton, SkeletonText } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/** Mirrors Import candidates: header, then the wizard panel (steps row, upload field, actions). */
export default function Loading() {
  return (
    <LoadingRegion className="grid gap-6">
      <PageHeaderSkeleton title="w-52" />
      <div className="grid gap-6">
        <Panel className="grid gap-4 p-6">
          <div className="flex flex-wrap gap-2">
            {["w-24", "w-28", "w-24"].map((w, i) => (
              <Skeleton key={i} className={`h-8 rounded-full ${w}`} />
            ))}
          </div>
          <SkeletonText bar="w-96 max-w-full" />
          <div className="grid gap-3">
            <Skeleton className="h-28 rounded-2xl" />
            <Skeleton className="h-10 w-36 rounded-full" />
          </div>
        </Panel>
      </div>
    </LoadingRegion>
  );
}
