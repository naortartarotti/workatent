import { SkeletonPage, LoadingHeader } from "@/components/shared/skeletons";
import { getT } from "@/i18n/server";
import { CandidateFormSkeleton, ResumeImportSkeleton } from "@/features/candidates/components/candidate-skeletons";

/** Mirrors New candidate: header, then the resume import card and the name-only form (max-w-4xl column). */
export default async function Loading() {
  const t = await getT("candidates");
  return (
    <SkeletonPage>
      <LoadingHeader title={t("new.title")} description={t("new.description")} />
      <div className="grid w-full max-w-4xl gap-5">
        <ResumeImportSkeleton />
        <CandidateFormSkeleton variant="new" />
      </div>
    </SkeletonPage>
  );
}
