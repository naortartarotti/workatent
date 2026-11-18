import { Skeleton } from "@/components/ui/skeleton";
import { HeaderSkeleton, SkeletonPage } from "@/components/shared/skeletons";

/** Cards per column: accepted, interviewing, offer, hired, closed. */
const COLUMNS = [3, 2, 1, 1, 0];

/**
 * /pipeline redirects to Referrals › Pipeline, so this mirrors that tab: header, the Received / Pipeline / Sent
 * tabs, then the board bleeding to the right edge: one 20rem column per stage (dot + name + count) with cards
 * (name, subtitle, fee + time-in-stage line, owner + status footer) or the dashed empty slot.
 */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderSkeleton />
      <Skeleton className="h-11 w-80 max-w-full rounded-full" />
      <div className="-mx-4 flex min-h-[calc(100dvh-10.5rem)] flex-col overflow-x-hidden pb-3 sm:-mr-8 sm:ml-0 lg:-mr-10">
        <div className="grid w-max flex-1 auto-cols-[20rem] grid-flow-col gap-3 px-4 sm:pl-0 sm:pr-8 lg:pr-10">
          {COLUMNS.map((cards, c) => (
            <div key={c} className="flex min-w-0 flex-col rounded-2xl bg-muted/35 p-2">
              <div className="flex items-center gap-2 px-2 pt-1.5 pb-2">
                <Skeleton className="size-2.5 rounded-full" />
                <Skeleton className="h-4 w-24 rounded-md" />
                <Skeleton className="ml-auto h-5 w-7 rounded-full" />
              </div>
              <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-2">
                {Array.from({ length: cards }).map((_, i) => (
                  <div key={i} className="rounded-2xl border border-border/60 bg-card p-4 shadow-card">
                    <div className="flex items-start gap-3">
                      <div className="grid min-w-0 flex-1 gap-1.5">
                        <Skeleton className="h-4 w-36 max-w-full rounded-md" />
                        <Skeleton className="h-3.5 w-44 max-w-full rounded-md" />
                      </div>
                      <Skeleton className="size-8 shrink-0 rounded-lg" />
                    </div>
                    <Skeleton className="mt-3 h-4 w-48 max-w-full rounded-md" />
                    <div className="mt-3 flex items-center justify-between gap-3 border-t border-border/60 pt-3">
                      <div className="flex items-center gap-2">
                        <Skeleton className="size-6 rounded-full" />
                        <Skeleton className="h-4 w-20 rounded-md" />
                      </div>
                      <Skeleton className="h-5 w-20 rounded-full" />
                    </div>
                  </div>
                ))}
                {cards === 0 ? <div className="h-16 rounded-2xl border border-dashed border-border" /> : null}
              </div>
            </div>
          ))}
        </div>
      </div>
    </SkeletonPage>
  );
}
