import { LoadingRegion, SkeletonText } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/** Settings › Connectors body: intro, then the gallery (search, category pills, connector cards). */
export default function Loading() {
  return (
    <LoadingRegion className="grid gap-6">
      <div className="grid gap-1">
        <SkeletonText className="h-7" bar="w-32" />
        <SkeletonText bar="w-96 max-w-full" />
      </div>
      <div className="grid gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <Skeleton className="h-10 w-full rounded-xl sm:w-72" />
          <div className="flex flex-wrap gap-2">
            {["w-14", "w-16", "w-20", "w-16"].map((w, i) => (
              <Skeleton key={i} className={`h-[34px] rounded-full ${w}`} />
            ))}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-3xl" />
          ))}
        </div>
      </div>
    </LoadingRegion>
  );
}
