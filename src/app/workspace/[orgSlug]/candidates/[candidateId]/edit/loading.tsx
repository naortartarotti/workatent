import { HeaderSkeleton, SkeletonPage } from "@/components/shared/skeletons";
import { CandidateFormSkeleton } from "@/features/candidates/components/candidate-skeletons";

/** Mirrors Edit candidate: header, then CandidateForm (name card, contact + matching open, three folded sections, buttons). */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderSkeleton />
      <div className="grid w-full gap-6">
        <CandidateFormSkeleton variant="edit" />
      </div>
    </SkeletonPage>
  );
}
