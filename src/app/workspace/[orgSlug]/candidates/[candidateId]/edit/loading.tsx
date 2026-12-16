import { SkeletonPage, LoadingHeader } from "@/components/shared/skeletons";
import { getT } from "@/i18n/server";
import { CandidateFormSkeleton } from "@/features/candidates/components/candidate-skeletons";

/** Mirrors Edit candidate: header, then CandidateForm (name card, contact + matching open, three folded sections, buttons). */
export default async function Loading() {
  const t = await getT("candidates");
  return (
    <SkeletonPage>
      <LoadingHeader description={t("edit.description")} />
      <div className="grid w-full gap-6">
        <CandidateFormSkeleton variant="edit" />
      </div>
    </SkeletonPage>
  );
}
