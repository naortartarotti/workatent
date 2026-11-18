import { Skeleton } from "@/components/ui/skeleton";
import { HeaderSkeleton, SkeletonPage } from "@/components/shared/skeletons";

/**
 * Loading shape of the Network Rules versions pages (VersionsShell): top bar (logo, back, account menu),
 * then header, language tabs, one version's text (TOC column + text panel) and, on the index, the history.
 */
export function VersionsSkeleton({ history = false }: { history?: boolean }) {
  return (
    <SkeletonPage className="min-h-dvh content-start gap-0 bg-background">
      <div className="border-b border-border/60 bg-sidebar">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <div className="flex items-center gap-3">
            <Skeleton className="size-8 rounded-xl" />
            <Skeleton className="h-9 w-20 rounded-full" />
          </div>
          <Skeleton className="h-11 w-full rounded-2xl sm:w-64" />
        </div>
      </div>
      <div className="mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)] gap-6 px-4 py-8 sm:px-8">
        <HeaderSkeleton />
        <Skeleton className="h-11 w-72 max-w-full rounded-full" />

        <div className="grid gap-4">
          <div className="grid gap-1.5">
            <Skeleton className="h-6 w-52 rounded-lg" />
            <Skeleton className="h-4 w-40 rounded-md" />
          </div>
          <Skeleton className="h-12 rounded-2xl lg:hidden" />
          <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
            <div className="hidden content-start gap-2.5 lg:grid">
              <Skeleton className="h-4 w-20 rounded-md" />
              {["w-40", "w-32", "w-36", "w-28", "w-40", "w-24"].map((w, i) => <Skeleton key={i} className={`h-3.5 rounded-md ${w}`} />)}
            </div>
            <div className="grid min-w-0 gap-4">
              <div className="grid gap-3 rounded-3xl border border-card-border bg-card p-5 sm:p-6">
                {Array.from({ length: 3 }).map((_, s) => (
                  <div key={s} className="grid gap-2 pb-3">
                    <Skeleton className="h-5 w-48 rounded-lg" />
                    <Skeleton className="h-4 w-full rounded-md" />
                    <Skeleton className="h-4 w-full rounded-md" />
                    <Skeleton className="h-4 w-3/4 rounded-md" />
                  </div>
                ))}
              </div>
              <Skeleton className="h-12 rounded-2xl" />
            </div>
          </div>
        </div>

        {history ? (
          <div className="grid gap-3">
            <Skeleton className="h-6 w-24 rounded-lg" />
            <div className="divide-y divide-border/60 rounded-3xl border border-card-border bg-card">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 px-5 py-4">
                  <Skeleton className="h-4 w-12 rounded-md" />
                  <Skeleton className="hidden h-4 w-24 rounded-md md:block" />
                  <Skeleton className="h-4 flex-1 rounded-md" />
                  <Skeleton className="h-4 w-20 rounded-md" />
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </SkeletonPage>
  );
}
