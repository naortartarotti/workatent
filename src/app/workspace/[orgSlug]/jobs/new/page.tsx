import { assertCan, getRequestContext } from "@/server/auth/context";
import { jobNetworkState } from "@/features/network-rules/job-network";
import { createJob } from "@/features/jobs/actions";
import { NewJobFlow } from "@/features/jobs/components/job-import";
import { getT } from "@/i18n/server";
import { integrations } from "@/server/env";
import { getLatestReferralFee, getOrgCountry } from "@/features/jobs/queries";
import { minorToMajorString } from "@/lib/money/format";

export async function generateMetadata() {
  return { title: (await getT("jobs"))("new.title") };
}

export default async function NewJobPage({
  params,
}: PageProps<"/workspace/[orgSlug]/jobs/new">) {
  const { orgSlug } = await params;
  const ctx = await getRequestContext(orgSlug);
  assertCan(ctx, "jobs:write");
  const [t, lastFee, country] = await Promise.all([getT("jobs"), getLatestReferralFee(ctx), getOrgCountry(ctx)]);
  return (
    <NewJobFlow
      title={t("new.title")}
      description={t("new.description")}
      orgSlug={orgSlug}
      action={createJob.bind(null, orgSlug)}
      cancelHref={`/workspace/${orgSlug}/jobs`}
      ai={integrations.ai}
      terms={{
        defaults: lastFee ? { amount: minorToMajorString(lastFee.feeMinor, lastFee.currency), currency: lastFee.currency, terms: lastFee.terms ?? "" } : null,
        referralCount: 0,
        updatedAt: null,
      }}
      defaults={{ salaryCurrency: ctx.currency }}
      defaultCountry={country ?? undefined}
      network={jobNetworkState(ctx, `/workspace/${orgSlug}/jobs/new`)}
    />
  );
}
