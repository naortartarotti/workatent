import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonPage, LoadingHeader } from "@/components/shared/skeletons";
import { getT } from "@/i18n/server";

const PANEL = "rounded-3xl border border-card-border bg-card p-5";

function Field() {
  return (
    <div className="grid gap-2">
      <Skeleton className="h-4 w-24 rounded-md" />
      <Skeleton className="h-10 rounded-xl" />
    </div>
  );
}

/** Mirrors Profile: header, identity panel (avatar + name, 2-col name/email, headline, specialties, regions, save), password panel, danger zone. */
export default async function Loading() {
  const t = await getT("profile");
  return (
    <SkeletonPage>
      <LoadingHeader title={t("title")} description={t("description")} />
      <div className={PANEL}>
        <div className="mb-6 flex items-center gap-4">
          <Skeleton className="size-14 shrink-0 rounded-full" />
          <div className="grid min-w-0 gap-1.5">
            <Skeleton className="h-6 w-44 max-w-full rounded-lg" />
            <Skeleton className="h-4 w-56 max-w-full rounded-md" />
          </div>
        </div>
        <div className="grid max-w-xl gap-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field />
            <Field />
          </div>
          <Field />
          <Field />
          <Field />
          <Skeleton className="h-10 w-24 rounded-full" />
        </div>
      </div>
      <div className={PANEL}>
        <Skeleton className="mb-3 h-6 w-32 rounded-lg" />
        <div className="grid max-w-xl gap-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field />
            <Field />
          </div>
          <Skeleton className="h-10 w-40 rounded-full" />
        </div>
      </div>
      <div className="rounded-3xl border border-danger/40 bg-card p-5">
        <Skeleton className="h-6 w-40 rounded-lg" />
        <Skeleton className="mt-2 h-4 w-full max-w-2xl rounded-md" />
        <Skeleton className="mt-4 h-10 w-40 rounded-full" />
      </div>
    </SkeletonPage>
  );
}
