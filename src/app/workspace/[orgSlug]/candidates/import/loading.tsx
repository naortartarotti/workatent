import { SkeletonPage, LoadingHeader } from "@/components/shared/skeletons";
import { getT } from "@/i18n/server";
import { ImportWizardSkeleton } from "@/features/candidates/components/candidate-skeletons";

/** Mirrors Import candidates: header, then the CSV upload card of the import wizard. */
export default async function Loading() {
  const t = await getT("candidates");
  return (
    <SkeletonPage>
      <LoadingHeader title={t("import.title")} description={t("import.description")} />
      <div className="grid w-full gap-6">
        <ImportWizardSkeleton />
      </div>
    </SkeletonPage>
  );
}
