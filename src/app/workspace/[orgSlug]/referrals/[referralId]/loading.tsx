import { Skeleton } from "@/components/ui/skeleton";
import { HeaderSkeleton, SkeletonPage } from "@/components/shared/skeletons";

const PANEL = "rounded-3xl border border-card-border bg-card p-6";

function PanelTitle({ action = false }: { action?: boolean }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <Skeleton className="h-6 w-40 rounded-lg" />
      {action ? <Skeleton className="h-8 w-32 rounded-full" /> : null}
    </div>
  );
}

/**
 * Mirrors a referral: header with score ring + direction eyebrow + status, the next-step bar, the 5-stage
 * progress panel, then candidate + messages (main) beside fit, agreement and timeline (aside).
 */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderSkeleton leading eyebrow actions={1} />

      {/* Next step bar */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-border/60 bg-card px-4 py-3">
        <Skeleton className="size-9 shrink-0 rounded-full" />
        <div className="grid min-w-0 flex-1 gap-1.5">
          <Skeleton className="h-4 w-72 max-w-full rounded-md" />
          <Skeleton className="h-3 w-48 max-w-full rounded-md" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-9 w-32 rounded-full" />
          <Skeleton className="h-9 w-9 rounded-full" />
        </div>
      </div>

      {/* Stage progress */}
      <div className={PANEL}>
        <div className="grid grid-cols-5 gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="min-w-0">
              <Skeleton className="h-1.5 rounded-full" />
              <div className="mt-3 flex items-center gap-1.5">
                <Skeleton className="size-4 shrink-0 rounded-full" />
                <Skeleton className="h-3.5 w-16 max-w-full rounded-md" />
              </div>
              <Skeleton className="mt-1.5 ml-5.5 hidden h-3 w-12 rounded-md sm:block" />
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6">
          {/* Candidate: key facts, skills/summary vs languages/arrangement */}
          <div className={`${PANEL} grid gap-6`}>
            <PanelTitle action />
            <div className="grid grid-cols-2 gap-y-4 sm:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="grid gap-1.5">
                  <Skeleton className="h-3 w-16 rounded-md" />
                  <Skeleton className="h-4 w-24 rounded-md" />
                </div>
              ))}
            </div>
            <div className="grid gap-6 border-t border-border/60 pt-6 sm:grid-cols-[1.4fr_1fr]">
              <div className="grid content-start gap-5">
                <div className="grid gap-2">
                  <Skeleton className="h-3 w-14 rounded-md" />
                  <div className="flex flex-wrap gap-1.5">
                    {["w-16", "w-20", "w-14", "w-24", "w-16"].map((w, i) => <Skeleton key={i} className={`h-6 rounded-full ${w}`} />)}
                  </div>
                </div>
                <div className="grid gap-2">
                  <Skeleton className="h-3 w-20 rounded-md" />
                  <Skeleton className="h-4 w-full rounded-md" />
                  <Skeleton className="h-4 w-full rounded-md" />
                  <Skeleton className="h-4 w-2/3 rounded-md" />
                </div>
              </div>
              <div className="grid content-start gap-5">
                {Array.from({ length: 2 }).map((_, i) => (
                  <div key={i} className="grid gap-2">
                    <Skeleton className="h-3 w-20 rounded-md" />
                    <div className="flex flex-wrap gap-1.5">
                      <Skeleton className="h-6 w-16 rounded-full" />
                      <Skeleton className="h-6 w-20 rounded-full" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Messages */}
          <div className={PANEL}>
            <PanelTitle />
            <div className="grid gap-3">
              <div className="flex items-end gap-2">
                <Skeleton className="size-7 shrink-0 rounded-full" />
                <Skeleton className="h-12 w-3/5 rounded-2xl" />
              </div>
              <Skeleton className="ml-auto h-10 w-1/2 rounded-2xl" />
            </div>
            <Skeleton className="mt-4 h-20 rounded-xl" />
          </div>
        </div>

        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6">
          {/* Fit */}
          <div className={PANEL}>
            <PanelTitle />
            <div className="grid gap-2">
              {["w-full", "w-5/6", "w-4/6"].map((w, i) => (
                <div key={i} className="flex gap-2">
                  <Skeleton className="size-4 shrink-0 rounded-full" />
                  <Skeleton className={`h-4 rounded-md ${w}`} />
                </div>
              ))}
            </div>
          </div>
          {/* Agreement split */}
          <div className={PANEL}>
            <PanelTitle action />
            <div className="grid grid-cols-3 gap-2">
              {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-2xl" />)}
            </div>
          </div>
          {/* Timeline */}
          <div className={PANEL}>
            <PanelTitle />
            <div className="grid gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex gap-3">
                  <Skeleton className="mt-1 size-2.5 shrink-0 rounded-full" />
                  <div className="grid flex-1 gap-1.5">
                    <Skeleton className="h-4 w-40 max-w-full rounded-md" />
                    <Skeleton className="h-3 w-24 rounded-md" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </SkeletonPage>
  );
}
