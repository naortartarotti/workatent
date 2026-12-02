import { assertCan, getRequestContext } from "@/server/auth/context";
import Link from "next/link";
import { History, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ListSearch } from "@/components/shared/list-search";
import { Pagination } from "@/components/shared/pagination";
import { AUDIT_PAGE_SIZE, listAuditEvents } from "@/features/audit/queries";
import { pageParam, searchTerm } from "@/lib/search";
import { Panel } from "@/components/shared/card";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionTitle } from "@/components/shared/page-header";
import { getFormatter, getT } from "@/i18n/server";
import { profileName } from "@/features/profile/display-name";

export async function generateMetadata() {
  return { title: (await getT("settings"))("audit.metaTitle") };
}

export default async function AuditPage({ params, searchParams }: PageProps<"/workspace/[orgSlug]/settings/audit">) {
  const { orgSlug } = await params;
  const sp = await searchParams;
  const q = searchTerm(sp.q);
  const page = pageParam(sp.page);
  const [ctx, t, f, tc] = await Promise.all([getRequestContext(orgSlug), getT("settings"), getFormatter(), getT("common")]);
  assertCan(ctx, "audit:read");
  const { rows, total } = await listAuditEvents(ctx, { q, page });
  const base = `/workspace/${orgSlug}/settings/audit`;
  // N10 (§5.14): labelled actions (dots → underscores); anything else keeps its code. Which rows a role
  // reads is decided by the audit_select policy (sanction events: org_admin only, AC-149).
  const N10_ACTIONS = new Set(["network_rules_org_accepted", "network_rules_member_accepted", "conduct_report_filed", "conduct_notice_sent", "conduct_response_submitted", "conduct_followup_sent", "conduct_followup_answered", "conduct_decided", "sanction_applied", "sanction_lifted", "sanction_immediate_hold", "sanction_review_requested", "sanction_reviewed", "settlement_mode_entered", "settlement_mode_exited", "conduct_incident_notice_sent", "referral_closed_stale_by_admin"]);
  const actionLabel = (code: string) => {
    const key = code.replace(/\./g, "_");
    return N10_ACTIONS.has(key) ? t(`audit.actions.${key}` as Parameters<typeof t>[0]) : null;
  };
  return (
    <div>
      <SectionTitle>{t("audit.metaTitle")}</SectionTitle>
      {q || total > 0 ? (
        <div className="mb-4">
          <ListSearch action={base} value={q} placeholder={t("audit.filterPlaceholder")} label={t("audit.filterLabel")} submitLabel={tc("actions.search")} />
        </div>
      ) : null}
      {rows.length === 0 && q ? (
        <EmptyState
          icon={SearchX}
          title={tc("search.noResultsTitle")}
          description={tc("search.noResultsBody", { q })}
          action={<Button variant="outline" asChild><Link href={base}>{tc("search.clear")}</Link></Button>}
        />
      ) : rows.length === 0 && total === 0 ? (
        <EmptyState icon={History} title={t("audit.empty")} description={t("audit.emptyDescription")} />
      ) : (
        <Panel className="overflow-x-auto p-0">
          <table className="w-full min-w-[640px] text-sm">
            <caption className="sr-only">{t("audit.caption")}</caption>
            <thead><tr className="border-b border-border text-left text-muted-foreground"><th scope="col" className="px-5 py-3 font-medium">{t("audit.when")}</th><th scope="col" className="px-5 py-3 font-medium">{t("audit.actor")}</th><th scope="col" className="px-5 py-3 font-medium">{t("audit.action")}</th><th scope="col" className="px-5 py-3 font-medium">{t("audit.entity")}</th></tr></thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.id} className="border-b border-border/60 last:border-0">
                  <td className="px-5 py-3 text-muted-foreground">{f.dateTime(e.created_at)}</td>
                  <td className="px-5 py-3">{e.actor ? profileName(e.actor, tc("deletedUser")) || e.actor.email || t("audit.system") : t("audit.system")}</td>
                  <td className="px-5 py-3">
                    {actionLabel(e.action) ? <span className="block text-sm">{actionLabel(e.action)}</span> : null}
                    <span className="font-mono text-xs text-muted-foreground">{e.action}</span>
                  </td>
                  <td className="px-5 py-3 text-muted-foreground">{e.entity_type}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}
      <div className="mt-4">
        <Pagination base={base} params={q ? { q } : {}} page={page} total={total} pageSize={AUDIT_PAGE_SIZE} />
      </div>
    </div>
  );
}
