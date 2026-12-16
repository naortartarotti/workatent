import { Panel } from "@/components/shared/card";
import { SkeletonPage, LoadingHeader } from "@/components/shared/skeletons";
import { getT } from "@/i18n/server";
import { Skeleton } from "@/components/ui/skeleton";
import { FieldSkeleton } from "@/features/admin/components/admin-skeletons";

/** S18 new conduct case: header, then one max-w-3xl panel (org, category, source radios, referral, description, files, submit). */
export default async function Loading() {
  const t = await getT("admin");
  return (
    <SkeletonPage>
      <LoadingHeader title={t("conduct.newCaseTitle")} description={null} />
      <Panel className="grid max-w-3xl gap-5">
        <FieldSkeleton />
        <FieldSkeleton />
        <div className="grid gap-2">
          <Skeleton className="mb-1 h-4 w-32 rounded-md" />
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex min-h-11 items-center gap-3 rounded-2xl border border-border/60 px-3">
              <Skeleton className="size-4 shrink-0 rounded-full" />
              <Skeleton className="h-4 w-40 max-w-full rounded-md" />
            </div>
          ))}
        </div>
        <FieldSkeleton hint />
        <FieldSkeleton control="textarea" hint />
        <div className="grid gap-1.5">
          <Skeleton className="h-4 w-28 rounded-md" />
          <Skeleton className="h-20 rounded-2xl opacity-70" />
        </div>
        <Skeleton className="h-11 w-36 rounded-full sm:h-10" />
      </Panel>
    </SkeletonPage>
  );
}
