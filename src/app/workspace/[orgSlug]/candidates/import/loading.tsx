import { HeaderSkeleton, SkeletonPage } from "@/components/shared/skeletons";
import { ImportWizardSkeleton } from "@/features/candidates/components/candidate-skeletons";

/** Mirrors Import candidates: header, then the CSV upload card of the import wizard. */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderSkeleton />
      <div className="grid w-full gap-6">
        <ImportWizardSkeleton />
      </div>
    </SkeletonPage>
  );
}
