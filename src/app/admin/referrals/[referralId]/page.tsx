import { notFound } from "next/navigation";
import { Info } from "lucide-react";
import { createClient } from "@/server/supabase/server";
import { getAdminReferralTerms } from "@/features/admin/queries";
import { isUuid } from "@/features/admin/referral-lookup";
import { SQL_CONFIDENTIAL_CLIENT } from "@/features/jobs/terms-display";
import { PageHeader } from "@/components/shared/page-header";
import { Alert } from "@/components/ui/alert";
import { Panel } from "@/components/shared/card";
import { StatusPill } from "@/components/shared/status-pill";
import { REFERRAL_STATUS } from "@/lib/labels";
import { getFormatter, getGlobalT, getT } from "@/i18n/server";

export async function generateMetadata() {
  return { title: (await getT("admin"))("referral.title") };
}

/**
 * Admin view of one referral (linked from conduct cases, org standing and ratings): who sent it to whom, for
 * which job, and where it stands. referral-fee-pivot BR-1: no terms, split, amendments or hire records any more.
 * The layout 404s non-admins; the read re-checks platform admin.
 */
export default async function AdminReferralPage({ params }: PageProps<"/admin/referrals/[referralId]">) {
  const { referralId } = await params;
  if (!isUuid(referralId)) notFound();
  const db = await createClient();
  const [t, tj, tg, f] = await Promise.all([getT("admin"), getT("jobs"), getGlobalT(), getFormatter()]);
  // The legacy read may be unavailable after the pivot: show the gap instead of failing the page.
  const r = await getAdminReferralTerms(db, referralId).catch(() => undefined);
  if (r === null) notFound();
  if (!r) {
    return (
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
        <PageHeader title={t("referral.title")} />
        <Alert tone="neutral" icon={Info} role={undefined} className="text-pretty">{t("referral.unavailable")}</Alert>
      </div>
    );
  }
  const status = r.status as keyof typeof REFERRAL_STATUS;
  const meta: [string, string][] = [
    [t("referral.meta.job"), r.job_title],
    [t("referral.meta.hiringOrg"), r.hiring_org_name],
    [t("referral.meta.sourcingOrg"), r.sourcing_org_name],
    [t("referral.meta.delivered"), r.delivered_at ? f.date(r.delivered_at) : t("referral.notDelivered")],
    [t("referral.meta.client"), r.client_label === SQL_CONFIDENTIAL_CLIENT ? tj("terms.clientConfidential") : r.client_label],
    [t("referral.meta.candidate"), r.candidate_label],
  ];

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <PageHeader title={r.job_title} description={`${r.sourcing_org_name} → ${r.hiring_org_name}`} actions={REFERRAL_STATUS[status] ? <StatusPill tone={REFERRAL_STATUS[status].tone} label={tg(`labels.referralStatus.${status}`)} /> : null} />
      <Panel className="p-6">
        <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
          {meta.map(([k, v]) => (
            <div key={k} className="min-w-0">
              <dt className="text-xs text-muted-foreground">{k}</dt>
              <dd className="mt-0.5 text-sm font-medium break-words">{v}</dd>
            </div>
          ))}
          <div className="min-w-0">
            <dt className="text-xs text-muted-foreground">{t("referral.meta.status")}</dt>
            <dd className="mt-0.5 text-sm font-medium">{REFERRAL_STATUS[status] ? tg(`labels.referralStatus.${status}`) : r.status}</dd>
          </div>
        </dl>
      </Panel>
    </div>
  );
}
