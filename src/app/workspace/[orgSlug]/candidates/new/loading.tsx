import { HeaderSkeleton, SkeletonPage } from "@/components/shared/skeletons";
import { CandidateFormSkeleton, ResumeImportSkeleton } from "@/features/candidates/components/candidate-skeletons";

/** Mirrors New candidate: header, then the resume import card and the name-only form (max-w-4xl column). */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderSkeleton />
      <div className="grid w-full max-w-4xl gap-5">
        <ResumeImportSkeleton />
        <CandidateFormSkeleton variant="new" />
      </div>
    </SkeletonPage>
  );
}
