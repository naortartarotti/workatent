import { Panel } from "@/components/shared/card";
import { LoadingRegion, SkeletonText } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/** Settings › Standing › an incident card: back link, then the incident panel (heading, text sections). */
export default function Loading() {
  return (
    <LoadingRegion className="grid gap-6">
      <Skeleton className="-ml-3 h-11 w-24 justify-self-start rounded-full sm:h-9" />
      <Panel className="grid gap-4">
        <div className="grid gap-1">
          <SkeletonText className="h-7" bar="w-56 max-w-full" />
          <SkeletonText bar="w-40" />
        </div>
        <div className="grid gap-4">
          <SkeletonText className="h-[22px]" bar="w-full max-w-2xl" />
          {["w-28", "w-36", "w-32"].map((w, i) => (
            <div key={i} className="grid gap-1.5">
              <SkeletonText bar={w} />
              <SkeletonText bar="w-80 max-w-full" />
              <SkeletonText bar="w-64 max-w-full" />
            </div>
          ))}
        </div>
      </Panel>
    </LoadingRegion>
  );
}
