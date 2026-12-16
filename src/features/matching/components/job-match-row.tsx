"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useFormatter, useGlobalT, useT } from "@/i18n/client";
import { InternalBadge, OwnJobBadge } from "./internal-badge";
import { REFERRAL_STATUS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { TriageActions, type OpportunityView } from "./opportunity-card";
import { feeAmount } from "@/lib/money/referral-fee";
import { MatchScore } from "./match-score";
import { PartnerReputation } from "@/features/ratings/components/partner-reputation";

/**
 * One match inside a group card. `subject="candidate"` (default) names the candidate (inside a job
 * card); `subject="job"` names the partner job (inside a candidate card). The whole row opens the details panel; the icon
 * actions and the primary button sit above that link (z-10) so they stay independently clickable.
 */
export function JobMatchRow({
  opp,
  orgSlug,
  detailHref,
  selected,
  subject = "candidate",
}: {
  opp: OpportunityView;
  orgSlug: string;
  detailHref: string;
  selected: boolean;
  subject?: "candidate" | "job";
}) {
  const t = useT("opportunities");
  const tg = useGlobalT();
  const f = useFormatter();
  const own = opp.is_internal;
  const fee = !own && opp.referral_fee_minor !== null && opp.referral_fee_currency ? feeAmount(f, opp.referral_fee_minor, opp.referral_fee_currency) : null;
  const submitted = opp.submitted;
  const canAct = !submitted && opp.band !== "not_eligible";
  const gaps = opp.gaps.length;
  const name = subject === "job" ? opp.job_title : opp.candidate_name;
  const sub =
    subject === "job"
      ? [own ? null : opp.job_org_name, opp.client_label, [tg(`labels.arrangement.${opp.work_arrangement}`), opp.location].filter(Boolean).join(", ")].filter(Boolean).join(" · ")
      : opp.candidate_headline ?? t("card.noHeadline");

  return (
    <div
      className={cn(
        // Phones: score | text, then the actions on their own line under the text (save/dismiss left,
        // Submit right). From sm up: one line.
        "group relative grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 rounded-2xl px-3 py-2.5 transition-colors hover:bg-muted/60 sm:flex sm:gap-3",
        selected && "bg-muted",
        opp.triage_state === "dismissed" && "opacity-60",
      )}
    >
      <MatchScore score={opp.score} band={opp.score_band} size="md" />

      <div className="min-w-0 sm:flex-1">
        <div className="flex items-center gap-2">
          {opp.is_new && canAct ? <span className="size-2 shrink-0 rounded-full bg-info" aria-label={t("card.new")} /> : null}
          <Link
            href={detailHref}
            scroll={false}
            aria-current={selected ? "true" : undefined}
            aria-label={t("row.details", { name })}
            className="truncate font-medium outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-ring"
          >
            {name}
          </Link>
          {subject === "job" && own ? <OwnJobBadge /> : subject === "job" && opp.internal ? <InternalBadge org={opp.job_org_name} /> : null}
        </div>
        <p className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-2 text-sm text-muted-foreground sm:flex-nowrap">
          <span className="line-clamp-2 sm:truncate">{sub}</span>
          {subject === "job" && !own && opp.job_org_id ? <PartnerReputation orgSlug={orgSlug} orgId={opp.job_org_id} orgName={opp.job_org_name} summary={opp.job_org_reputation} /> : null}
          {gaps ? <span className="shrink-0 text-warning">· {t("row.gaps", { count: gaps })}</span> : null}
        </p>
        {subject === "job" && fee ? <p className="mt-0.5 text-sm font-semibold tabular-nums text-success sm:hidden">{fee} <span className="font-normal text-muted-foreground">{t("fee.title")}</span></p> : null}
      </div>

      {/* Inside a candidate card each row is a different job, so its referral fee differs: show it per row (BR-7). */}
      {subject === "job" && fee ? (
        <div className="hidden shrink-0 text-right sm:block">
          <p className="text-sm font-semibold tabular-nums text-success">{fee}</p>
          <p className="text-xs text-muted-foreground">{t("fee.title")}</p>
        </div>
      ) : null}

      {(submitted && opp.referral_id) || canAct ? (
        <div className="col-start-2 flex items-center justify-between gap-1 sm:ml-auto sm:shrink-0 sm:justify-start">
          <div className="flex items-center gap-1">
            {submitted && opp.referral_id ? (
              <Button variant="outline" size="sm" asChild className="relative z-10">
                <Link href={`/workspace/${orgSlug}/referrals/${opp.referral_id}`}>{tg(`labels.referralStatus.${opp.referral_status as keyof typeof REFERRAL_STATUS}`)}</Link>
              </Button>
            ) : null}
            {canAct ? <TriageActions opp={opp} orgSlug={orgSlug} compact={!own} shortlist={own} /> : null}
          </div>
          {canAct && !own && opp.triage_state !== "dismissed" ? (
            <Button size="sm" asChild className="relative z-10 min-h-11 px-5 sm:ml-1 sm:min-h-8 sm:px-3">
              <Link href={`/workspace/${orgSlug}/opportunities/${opp.match_id}`} aria-label={t("row.submitAria", { name: opp.candidate_name })}>
                {t("row.submit")}
              </Link>
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
