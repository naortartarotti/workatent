import { Panel } from "@/components/shared/card";
import { HeaderSkeleton, SkeletonPage } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";
import { FieldSkeleton } from "./admin-skeletons";

/**
 * S6 new / edit Network Rules version: header, the meta panel (label + approval, version type radios,
 * effective date, legal reason), the locale tabs with summary and text editor, then the action row.
 */
export async function RulesVersionFormSkeleton() {
  return (
    <SkeletonPage>
      <HeaderSkeleton />
      <Panel className="grid gap-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <FieldSkeleton hint />
          <FieldSkeleton hint />
        </div>
        <div className="grid gap-2">
          <Skeleton className="mb-1 h-4 w-24 rounded-md" />
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex min-h-11 items-start gap-3 rounded-2xl border border-border/60 p-3">
              <Skeleton className="mt-0.5 size-4 shrink-0 rounded-full" />
              <div className="grid min-w-0 flex-1 gap-1.5">
                <Skeleton className="h-4 w-32 rounded-md" />
                <Skeleton className="h-3 w-72 max-w-full rounded-md opacity-70" />
              </div>
            </div>
          ))}
        </div>
        <FieldSkeleton hint className="max-w-xs" />
        <FieldSkeleton control="textarea" hint />
      </Panel>
      <div className="grid gap-4">
        <Skeleton className="h-9 w-full rounded-lg sm:w-56" />
        <FieldSkeleton control="textarea" hint />
        <Skeleton className="h-9 w-40 rounded-lg" />
        <div className="grid content-start gap-1.5">
          <Skeleton className="h-4 w-28 rounded-md" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
        <Skeleton className="h-4 w-48 rounded-md opacity-70" />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
        <Skeleton className="h-11 w-full rounded-full sm:h-10 sm:w-28" />
        <Skeleton className="h-11 w-full rounded-full sm:h-10 sm:w-32" />
        <Skeleton className="h-11 w-full rounded-full sm:h-10 sm:w-28" />
      </div>
    </SkeletonPage>
  );
}
