import { Panel } from "@/components/shared/card";
import { SkeletonPage, LoadingHeader } from "@/components/shared/skeletons";
import { getT } from "@/i18n/server";
import { Skeleton } from "@/components/ui/skeleton";
import { SectionTitleSkeleton, TablePanelSkeleton } from "@/features/admin/components/admin-skeletons";

/** S5 Network Rules versions: header + New button, drafts list, the current version card, then the published history table. */
export default async function Loading() {
  const t = await getT("admin");
  return (
    <SkeletonPage>
      <LoadingHeader title={t("networkRules.title")} description={t("networkRules.description")} actions={1} />
      <Panel>
        <SectionTitleSkeleton />
        <div className="divide-y divide-border/60">
          {[0, 1].map((i) => (
            <div key={i} className="flex items-center justify-between gap-3 py-3">
              <Skeleton className="h-4 w-40 rounded-md" />
              <Skeleton className="h-8 w-16 rounded-full" />
            </div>
          ))}
        </div>
      </Panel>
      <Panel className="grid gap-2">
        <div className="mb-1 flex items-center justify-between gap-3">
          <Skeleton className="h-6 w-48 max-w-full rounded-lg" />
          <Skeleton className="h-5 w-20 rounded-full" />
        </div>
        <Skeleton className="h-4 w-72 max-w-full rounded-md opacity-70" />
        <Skeleton className="h-4 w-48 rounded-md" />
        <div className="flex flex-wrap gap-1">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-6 w-20 rounded-md" />)}
        </div>
      </Panel>
      <TablePanelSkeleton title stack={false} columns={["text", "muted", "muted", "muted", "text", "code"]} rows={4} />
    </SkeletonPage>
  );
}
