import { HeaderSkeleton, SkeletonPage } from "@/components/shared/skeletons";
import { JobFormSkeleton } from "@/features/jobs/components/job-form-skeleton";

/** Mirrors Edit job: header, the three JobForm panels (role, requirements, partner referrals), then Cancel / Save. */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderSkeleton />
      <div className="grid w-full gap-6">
        <JobFormSkeleton buttons />
      </div>
    </SkeletonPage>
  );
}
