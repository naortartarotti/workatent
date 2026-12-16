import { notFound } from "next/navigation";
import { assertCan, getRequestContext } from "@/server/auth/context";
import { getCandidate } from "@/features/candidates/queries";
import { updateCandidate } from "@/features/candidates/actions";
import { CandidateForm } from "@/features/candidates/components/candidate-form";
import { PageHeader } from "@/components/shared/page-header";
import { toCandidateDefaults } from "@/features/candidates/defaults";
import { getT } from "@/i18n/server";

export async function generateMetadata() {
  return { title: (await getT("candidates"))("edit.metaTitle") };
}

export default async function EditCandidatePage({ params }: PageProps<"/workspace/[orgSlug]/candidates/[candidateId]/edit">) {
  const { orgSlug, candidateId } = await params;
  const ctx = await getRequestContext(orgSlug);
  assertCan(ctx, "candidates:write");
  const c = await getCandidate(ctx, candidateId);
  if (!c || c.status === "deleted") notFound();
  const { data: exp } = await ctx.db
    .from("candidate_experiences")
    .select("title, company, start_date, end_date, description")
    .eq("candidate_id", candidateId)
    .eq("organization_id", ctx.organizationId)
    .order("start_date", { ascending: false, nullsFirst: false });
  const t = await getT("candidates");
  return (
    <div className="grid gap-6">
      <PageHeader title={t("edit.title", { name: c.full_name })} description={t("edit.description")} />
      <div className="grid w-full gap-6">
      <CandidateForm
        action={updateCandidate.bind(null, orgSlug, candidateId)}
        cancelHref={`/workspace/${orgSlug}/candidates/${candidateId}`}
        submitLabel={t("edit.submit")}
        defaults={toCandidateDefaults(c, exp ?? [], ctx.currency)}
      />
    </div>
    </div>
  );
}
