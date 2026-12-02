import { Skeleton } from "@/components/ui/skeleton";
import { HeaderSkeleton, SkeletonPage } from "@/components/shared/skeletons";

const PANEL = "rounded-3xl border border-card-border bg-card shadow-card";

function InfoRow() {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <Skeleton className="size-9 shrink-0 rounded-xl" />
      <div className="grid min-w-0 flex-1 gap-1.5 pt-0.5">
        <Skeleton className="h-3 w-16 rounded-md" />
        <Skeleton className="h-4 w-36 max-w-full rounded-md" />
      </div>
    </div>
  );
}

function ChipRow({ widths }: { widths: string[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {widths.map((w, i) => <Skeleton key={i} className={`h-6 ${w} rounded-full`} />)}
    </div>
  );
}

/**
 * Mirrors a candidate record: back button + eyebrow header with Edit and status menu, then the
 * 340px sticky profile card (cover, photo, contact rows, location boxes, skills) beside the main column
 * (four stat cards, the five tabs, About, Mobility, then Experience + Languages side by side).
 */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderSkeleton leading eyebrow actions={2} />
      <div className="grid items-start gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
        {/* Profile card */}
        <div className={`${PANEL} overflow-hidden lg:sticky lg:top-28`}>
          <div className="h-24 bg-muted/60" />
          <div className="grid gap-6 px-6 pb-6">
            <div className="-mt-14">
              <Skeleton className="size-28 rounded-[1.75rem] ring-4 ring-card" />
              <Skeleton className="mt-4 h-7 w-48 max-w-full rounded-lg" />
              <Skeleton className="mt-2 h-4 w-40 max-w-full rounded-md" />
              <Skeleton className="mt-3 h-6 w-24 rounded-full" />
            </div>
            <div className="grid gap-3.5">
              <Skeleton className="h-3 w-20 rounded-md" />
              <InfoRow />
              <InfoRow />
              <InfoRow />
            </div>
            <div className="grid grid-cols-2 gap-2">
              {Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className="grid gap-1.5 rounded-2xl border border-border/60 p-3">
                  <Skeleton className="h-3 w-14 rounded-md" />
                  <Skeleton className="h-4 w-20 rounded-md" />
                </div>
              ))}
            </div>
            <div className="grid gap-4">
              <div className="grid gap-2">
                <Skeleton className="h-3 w-14 rounded-md" />
                <ChipRow widths={["w-16", "w-20", "w-14", "w-24", "w-16"]} />
              </div>
              <div className="grid gap-2">
                <Skeleton className="h-3 w-24 rounded-md" />
                <ChipRow widths={["w-16", "w-20"]} />
              </div>
            </div>
            <div className="border-t border-border/60 pt-4">
              <Skeleton className="h-4 w-40 rounded-md" />
            </div>
            <Skeleton className="h-10 w-full rounded-full" />
          </div>
        </div>

        {/* Main column */}
        <div className="grid min-w-0 content-start gap-6">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="grid min-w-0 gap-2 rounded-3xl border border-border/60 bg-card p-5">
                <Skeleton className="h-6 w-16 rounded-lg" />
                <Skeleton className="h-4 w-24 max-w-full rounded-md" />
              </div>
            ))}
          </div>

          <Skeleton className="h-11 w-[34rem] max-w-full rounded-full" />

          <div className={`${PANEL} p-6`}>
            <Skeleton className="mb-4 h-5 w-24 rounded-lg" />
            <div className="grid gap-2">
              <Skeleton className="h-4 w-full rounded-md" />
              <Skeleton className="h-4 w-full rounded-md" />
              <Skeleton className="h-4 w-11/12 rounded-md" />
              <Skeleton className="h-4 w-2/3 rounded-md" />
            </div>
          </div>

          <div className={`${PANEL} p-6`}>
            <Skeleton className="mb-4 h-5 w-36 rounded-lg" />
            <div className="grid gap-5 sm:grid-cols-2">
              <InfoRow />
              <InfoRow />
              <InfoRow />
              <InfoRow />
            </div>
            <Skeleton className="mt-5 h-3 w-72 max-w-full rounded-md" />
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <div className={`${PANEL} p-6`}>
              <Skeleton className="mb-4 h-5 w-28 rounded-lg" />
              <div className="grid gap-4">
                {Array.from({ length: 2 }).map((_, i) => (
                  <div key={i} className="flex gap-3">
                    <Skeleton className="size-10 shrink-0 rounded-xl" />
                    <div className="grid min-w-0 flex-1 gap-1.5">
                      <Skeleton className="h-4 w-40 max-w-full rounded-md" />
                      <Skeleton className="h-3.5 w-52 max-w-full rounded-md" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className={`${PANEL} p-6`}>
              <Skeleton className="mb-4 h-5 w-28 rounded-lg" />
              <ChipRow widths={["w-20", "w-16"]} />
              <div className="mt-5 grid gap-3 border-t border-border/60 pt-5">
                {Array.from({ length: 2 }).map((_, i) => (
                  <div key={i} className="grid gap-1.5">
                    <Skeleton className="h-3 w-16 rounded-md" />
                    <Skeleton className="h-4 w-32 rounded-md" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </SkeletonPage>
  );
}
