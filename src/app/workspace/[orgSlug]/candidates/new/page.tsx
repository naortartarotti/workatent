import { getRequestContext, assertCan } from "@/server/auth/context";
import { createCandidate } from "@/features/candidates/actions";
import { getOrganizationCountry } from "@/features/candidates/queries";
import { NewCandidateFlow } from "@/features/candidates/components/resume-import";
import { integrations } from "@/server/env";
import { PageHeader } from "@/components/shared/page-header";
import { getT } from "@/i18n/server";

export async function generateMetadata() {
  return { title: (await getT("candidates"))("new.title") };
}

export default async function NewCandidatePage({ params }: PageProps<"/workspace/[orgSlug]/candidates/new">) {
  const { orgSlug } = await params;
  const ctx = await getRequestContext(orgSlug);
  assertCan(ctx, "candidates:write");
  const [t, country] = await Promise.all([getT("candidates"), getOrganizationCountry(ctx)]);
  return (
    <div className="grid gap-6">
      <PageHeader
        title={t("new.title")}
        description={t("new.description")}
      />
      <NewCandidateFlow
        orgSlug={orgSlug}
        ai={integrations.ai}
        action={createCandidate.bind(null, orgSlug)}
        cancelHref={`/workspace/${orgSlug}/candidates`}
        submitLabel={t("new.submit")}
        defaults={{ salaryCurrency: ctx.currency }}
        countryDefault={country ?? undefined}
      />
    </div>
  );
}
