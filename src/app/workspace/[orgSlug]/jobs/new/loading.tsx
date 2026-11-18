import { HeaderSkeleton, SkeletonPage } from "@/components/shared/skeletons";
import { JobFormSkeleton, JobImportSkeleton } from "@/features/jobs/components/job-form-skeleton";

/** Mirrors New job: header carrying Cancel / Save draft / Publish, the import card, then the three JobForm panels. */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderSkeleton actions={3} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
        <JobImportSkeleton />
        <JobFormSkeleton />
      </div>
    </SkeletonPage>
  );
}
