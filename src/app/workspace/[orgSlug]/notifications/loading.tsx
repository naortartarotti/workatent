import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonPage, LoadingHeader } from "@/components/shared/skeletons";
import { getT } from "@/i18n/server";

/** Mirrors Notifications: header with "mark all read", then one panel of rows (unread dot, title + body, time). */
export default async function Loading() {
  const t = await getT("activity");
  return (
    <SkeletonPage>
      <LoadingHeader title={t("title")} description={t("description")} />
      <div className="divide-y divide-border/60 rounded-3xl border border-card-border bg-card">
        {["w-64", "w-52", "w-72", "w-48", "w-60", "w-56", "w-44", "w-64"].map((w, i) => (
          <div key={i} className="flex items-start gap-3 px-5 py-4">
            <Skeleton className="mt-1.5 size-2 shrink-0 rounded-full" />
            <div className="grid min-w-0 flex-1 gap-1.5">
              <Skeleton className={`h-4 max-w-full rounded-md ${w}`} />
              <Skeleton className="h-3.5 w-80 max-w-full rounded-md" />
            </div>
            <Skeleton className="h-3 w-14 shrink-0 rounded-md" />
          </div>
        ))}
      </div>
    </SkeletonPage>
  );
}
