import { SkeletonPage, LoadingHeader } from "@/components/shared/skeletons";
import { getT } from "@/i18n/server";
import { JobFormSkeleton } from "@/features/jobs/components/job-form-skeleton";

/** Mirrors Edit job: header, the three JobForm panels (role, requirements, partner referrals), then Cancel / Save. */
export default async function Loading() {
  const t = await getT("jobs");
  return (
    <SkeletonPage>
      <LoadingHeader description={t("edit.description")} />
      <div className="grid w-full gap-6">
        <JobFormSkeleton buttons />
      </div>
    </SkeletonPage>
  );
}
