import { GroupedSectionSkeleton, LoadingRegion, PageHeaderSkeleton, SegmentedNavSkeleton } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Mirrors Referrals: header, the Received / Sent / Pipeline tabs, the bucket pills + sort toggle, then
 * one card per job with its referral rows (the received queue and the sent list share this shape).
 */
export default function Loading() {
  return (
    <LoadingRegion className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <PageHeaderSkeleton title="w-36" />
      <SegmentedNavSkeleton segments={["w-28", "w-20", "w-24"]} />
      <div className="grid min-w-0 content-start gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap gap-1 rounded-full border border-border bg-card p-1">
            {["w-20", "w-24", "w-20"].map((w, i) => (
              <Skeleton key={i} className={`h-9 rounded-full ${w} ${i > 0 ? "bg-muted" : ""}`} />
            ))}
          </div>
          <Skeleton className="ml-auto h-8 w-40 rounded-full bg-muted" />
        </div>
        <div className="grid gap-3">
          <GroupedSectionSkeleton rows={3} />
          <GroupedSectionSkeleton rows={2} />
        </div>
      </div>
    </LoadingRegion>
  );
}
