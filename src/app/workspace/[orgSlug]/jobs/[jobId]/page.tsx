import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronDown, ChevronRight, Eye, EyeOff, KanbanSquare, Pencil } from "lucide-react";
import { can, getRequestContext } from "@/server/auth/context";
import { getJob, getJobsReferralFeeState, listJobReferrals } from "@/features/jobs/queries";
import { hiddenReasonOf, restrictionReasonOf } from "@/features/jobs/nudge";
import { getJobMatchSummary, listJobInternalMatches } from "@/features/matching/queries";
import { MatchScore } from "@/features/matching/components/match-score";
import { scoreBand } from "@/features/matching/domain/engine";
import { JobStatusActions } from "@/features/jobs/components/job-status-actions";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/shared/card";
import { PageHeader } from "@/components/shared/page-header";
import { StatusPill } from "@/components/shared/status-pill";
import { SkillChips } from "@/components/shared/skill-chips";
import { MarkdownText } from "@/components/shared/markdown-text";
import { InitialsAvatar } from "@/components/shared/initials-avatar";
import { Flash } from "@/components/shared/flash";
import { BAND, JOB_STATUS, REFERRAL_STATUS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { getFormatter, getGlobalT, getT } from "@/i18n/server";

export async function generateMetadata() {
  return { title: (await getT("jobs"))("detail.metaTitle") };
}

export default async function JobPage({ params, searchParams }: PageProps<"/workspace/[orgSlug]/jobs/[jobId]">) {
  const { orgSlug, jobId } = await params;
  const sp = await searchParams;
  const ctx = await getRequestContext(orgSlug);
  const job = await getJob(ctx, jobId);
  if (!job) notFound();
  const [summary, referrals, [feeRow], internalMatches, t, tg, f, tp] = await Promise.all([
    getJobMatchSummary(ctx, jobId),
    listJobReferrals(ctx, jobId),
    getJobsReferralFeeState(ctx, jobId),
    // internal-matching BR-7: our own candidates that fit this job ([] without candidates:read).
    listJobInternalMatches(ctx, jobId),
    getT("jobs"),
    getGlobalT(),
    getFormatter(),
    getT("pipeline"),
  ]);
  const canSeeOwnCandidates = can(ctx, "candidates:read");
  const st = JOB_STATUS[job.status];
  const canWrite = can(ctx, "jobs:write");
  const editHref = `/workspace/${orgSlug}/jobs/${jobId}/edit`;
  // Partner matching runs only on partner-visible jobs; the owner gets the reason (BR-2: a fee is required).
  const fee = feeRow?.referral_fee_minor && feeRow.referral_fee_currency ? { minor: feeRow.referral_fee_minor, currency: feeRow.referral_fee_currency } : null;
  const hidden = job.status === "active" ? ((job.accepts_external_referrals ? restrictionReasonOf(ctx.restriction) : null) ?? hiddenReasonOf(feeRow)) : null;
  const isOrgAdmin = ctx.membershipRole === "org_admin";
  const tn = await getT("network");
  const rulesLabel = ctx.rules.required?.label ?? ctx.rules.current?.label ?? "";
  const matching = job.accepts_external_referrals && job.status === "active" && Boolean(feeRow?.partner_visible);
  const location = [job.location_city, job.location_region, job.location_country].filter(Boolean).join(", ");
  const partnerFits = summary.strong_count + summary.potential_count;

  const visibility = [
    { label: t("detail.visible.always"), shown: true },
    { label: t("detail.visible.fee"), shown: true },
    { label: t("detail.visible.description"), shown: job.share_description },
    { label: t("detail.visible.location"), shown: job.share_location },
    { label: t("detail.visible.compensation"), shown: job.share_salary },
    { label: t("detail.visible.clientName"), shown: !job.client_confidential },
  ];

  const salary =
    job.salary_min && job.salary_max
      ? `${f.money(job.salary_min, job.salary_currency, { whole: true, code: true })} – ${f.money(job.salary_max, job.salary_currency, { whole: true, code: true })}`
      : job.salary_min || job.salary_max
        ? f.money((job.salary_min || job.salary_max)!, job.salary_currency, { whole: true, code: true })
        : "—";

  const mobility = [
    job.travel_requirement ? tg(`labels.travel.${job.travel_requirement as "none" | "occasional" | "frequent"}`) : null,
    job.visa_sponsorship ? t("detail.visaSponsorship") : null,
    job.relocation_support ? t("detail.relocationSupport") : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const facts: { label: string; value: string; className?: string }[] = [
    { label: t("detail.seniority"), value: `${job.seniority ? tg(`labels.seniority.${job.seniority}`) : "—"}${job.min_years_experience !== null ? ` · ${t("detail.years", { years: job.min_years_experience })}` : ""}` },
    { label: t("detail.location"), value: location || "—" },
    { label: t("detail.compensation"), value: salary },
    { label: t("detail.languages"), value: job.languages.join(", ") || "—", className: "capitalize" },
    ...(mobility ? [{ label: t("detail.mobility"), value: mobility }] : []),
    { label: t("detail.owner"), value: job.owner?.full_name || "—" },
    { label: t("detail.posted"), value: f.date(job.created_at) },
  ];

  // Matching state, shown first in the summary line under the header. "Hidden from partners" comes first (spec 2.2).
  const editTermsHref = `${editHref}#terms`;
  const banner = hidden
    ? {
        tone: "warning" as const,
        title: t("nudge.title"),
        body:
          hidden === "network_hold"
            ? t("nudge.bodyHold")
            : hidden === "rules_not_accepted"
              ? t("nudge.bodyRules")
              : hidden === "no_fee"
            ? t("nudge.bodyFee")
            : hidden === "not_permanent"
              ? t("nudge.bodyPermanent")
              : t("nudge.bodyClientName"),
        // N10: the org-level CTA goes to the standing page (hold) or the accept page (rules), org admins only.
        cta: hidden === "network_hold" || hidden === "rules_not_accepted" ? isOrgAdmin : canWrite,
        ctaHref:
          hidden === "network_hold"
            ? `/workspace/${orgSlug}/settings/standing`
            : hidden === "rules_not_accepted"
              ? `/workspace/${orgSlug}/accept-rules?v=${encodeURIComponent(rulesLabel)}`
              : hidden === "not_permanent" ? editHref : hidden === "no_client_name" ? `${editHref}#client` : editTermsHref,
        ctaLabel: hidden === "network_hold" ? tn("banner.cta.standing") : hidden === "rules_not_accepted" ? tn("banner.cta.accept") : hidden === "no_fee" ? t("nudge.ctaFee") : hidden === "no_client_name" ? t("nudge.ctaClientName") : t("nudge.ctaEdit"),
      }
    : !job.accepts_external_referrals
    ? { tone: "warning" as const, title: t("detail.matchingClosed"), body: t("detail.privacyNotOpen"), cta: canWrite, ctaHref: editHref, ctaLabel: t("detail.editCta") }
    : job.status !== "active"
      ? { tone: "info" as const, title: t("detail.matchingPaused"), body: t("detail.privacyNotPublished"), cta: false, ctaHref: editHref, ctaLabel: "" }
      : {
          tone: "success" as const,
          title: t("detail.matchingLive"),
          body: summary.last_refreshed_at ? t("detail.privacyShortRefreshed", { when: f.relative(summary.last_refreshed_at) }) : t("detail.privacyShort"),
          cta: false,
          ctaHref: editHref,
          ctaLabel: "",
        };
  const dotTone = { success: "bg-success", warning: "bg-warning", info: "bg-info" }[banner.tone];
  const showFee = job.accepts_external_referrals || fee;
  const feeTerms = feeRow?.referral_fee_terms?.trim();
  const sectionTitle = "flex items-baseline gap-1.5 text-sm font-semibold tracking-tight";
  const rowLink = "group flex items-center gap-3 rounded-2xl px-2 py-2.5 transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";
  const disclosure = "group border-t border-border/60 pt-3";
  const disclosureSummary =
    "flex cursor-pointer list-none items-center justify-between gap-2 rounded-md text-sm font-medium hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [&::-webkit-details-marker]:hidden";

  return (
    // One shrinkable track: truncated lists can't widen the page past 375px (AC-62, QA-PRE-03).
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <PageHeader
        title={job.title}
        description={[job.client_name ? (job.client_confidential ? t("detail.clientConfidential", { client: job.client_name }) : job.client_name) : t("detail.clientNotSet"), tg(`labels.arrangement.${job.work_arrangement}`), tg(`labels.contract.${job.contract_type}`), location].filter(Boolean).join(" · ")}
        actions={
          <>
            <StatusPill tone={st.tone} label={tg(`labels.jobStatus.${job.status}`)} />
            {canWrite ? (
              <>
                <Button variant="outline" asChild><Link href={`/workspace/${orgSlug}/referrals?tab=pipeline&job=${jobId}`}><KanbanSquare className="size-4" aria-hidden /> {tp("title")}</Link></Button>
                <Button variant="outline" asChild><Link href={editHref}><Pencil className="size-4" aria-hidden /> {t("detail.edit")}</Link></Button>
                <JobStatusActions orgSlug={orgSlug} jobId={jobId} status={job.status} variant={job.status === "draft" || job.status === "paused" ? "buttons" : "menu"} />
              </>
            ) : null}
          </>
        }
      />
      {sp.created ? <Flash message={job.status === "active" ? t("detail.flashPublished") : t("detail.flashDraft")} /> : null}
      {sp.updated ? <Flash message={t("detail.flashUpdated")} /> : null}

      {/* One summary line: matching state · partner fits · referrals. The banner body is the tooltip. */}
      <section aria-label={t("detail.summaryLabel")} className="-mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-2" title={banner.body}>
          <span className={cn("size-2 shrink-0 rounded-full", dotTone, banner.tone === "success" && "animate-pulse")} aria-hidden />
          <span className="font-medium text-foreground">{banner.title}</span>
          <span className="sr-only">. {banner.body}</span>
        </span>
        {banner.cta ? (
          <Link href={banner.ctaHref} className="rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
            {banner.ctaLabel}
          </Link>
        ) : null}
        {matching ? (
          <>
            <span aria-hidden>·</span>
            <span><span className="font-medium text-foreground tabular-nums">{summary.strong_count}</span> {t("detail.summaryStrong", { count: summary.strong_count })}</span>
            <span aria-hidden>·</span>
            <span><span className="font-medium text-foreground tabular-nums">{summary.potential_count}</span> {t("detail.summaryPartial", { count: summary.potential_count })}</span>
          </>
        ) : null}
        <span aria-hidden>·</span>
        <span><span className="font-medium text-foreground tabular-nums">{referrals.length}</span> {t("detail.summaryReferrals", { count: referrals.length })}</span>
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {/* Candidates: who partners sent you, then fits from your own base. */}
        <Panel className="grid min-w-0 gap-6 p-6">
          <h2 className="text-lg font-semibold tracking-tight">{t("detail.candidatesTitle")}</h2>

          <section aria-labelledby="referred-title" className="-mt-2 grid gap-2">
            <h3 id="referred-title" className={sectionTitle}>
              {t("detail.referredTitle")}
              <span className="font-normal text-muted-foreground tabular-nums">· {referrals.length}</span>
            </h3>
            {referrals.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {t("detail.submittedEmptyShort")}
                {matching && partnerFits > 0 ? <> <span className="font-medium text-success">{t("detail.submittedEmptyMatches", { count: partnerFits })}</span></> : null}
              </p>
            ) : (
              <ul className="-mx-2 grid grid-cols-[minmax(0,1fr)] gap-0.5">
                {referrals.map((r) => {
                  const partner = r.source_org && !r.source_org.deleted_at ? r.source_org.name : null;
                  return (
                    <li key={r.id}>
                      <Link href={`/workspace/${orgSlug}/referrals/${r.id}`} className={rowLink}>
                        {r.fit_score != null ? <MatchScore score={r.fit_score} band={scoreBand(r.fit_score)} size="md" /> : <InitialsAvatar name={r.candidate_label} className="size-11 text-xs" />}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{r.candidate_label}</span>
                          <span className="block truncate text-xs text-muted-foreground">{[partner, f.relative(r.submitted_at)].filter(Boolean).join(" · ")}</span>
                        </span>
                        <StatusPill tone={REFERRAL_STATUS[r.status].tone} label={tg(`labels.referralStatus.${r.status}`)} />
                        <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* internal-matching BR-7: our own candidates who fit, next to the anonymized partner counts. */}
          {canSeeOwnCandidates ? (
            <section aria-labelledby="base-title" className="grid gap-2 border-t border-border/60 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <h3 id="base-title" className={sectionTitle}>
                  {t("detail.baseTitle")}
                  <span className="font-normal text-muted-foreground tabular-nums">· {internalMatches.length}</span>
                </h3>
                {internalMatches.length && can(ctx, "referrals:submit") ? (
                  <Link href={`/workspace/${orgSlug}/opportunities?scope=mine&job=${jobId}`} className="rounded-sm text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                    {t("detail.internalSeeAll")}
                  </Link>
                ) : null}
              </div>
              <p className="-mt-1 text-xs text-muted-foreground">{t("detail.internalHint")}</p>
              {internalMatches.length === 0 ? (
                <p className="text-sm text-muted-foreground">{job.status === "active" ? t("detail.internalEmptyBody") : t("detail.internalEmptyInactive")}</p>
              ) : (
                <ul className="-mx-2 grid grid-cols-[minmax(0,1fr)] gap-0.5">
                  {internalMatches.map((m) => (
                    <li key={m.match_id}>
                      <Link href={`/workspace/${orgSlug}/candidates/${m.candidate_id}`} className={rowLink}>
                        <MatchScore score={m.score} band={scoreBand(m.score)} size="md" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{m.candidate_name}</span>
                          <span className="block truncate text-xs text-muted-foreground">{m.candidate_headline ?? t("detail.internalNoHeadline")}</span>
                        </span>
                        <StatusPill size="sm" tone={BAND[m.band as keyof typeof BAND].tone} label={tg(`labels.band.${m.band as keyof typeof BAND}`)} />
                        <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ) : null}
        </Panel>

        {/* Summary: fee first, then the facts, requirements and the long-form details folded away. */}
        <Panel className="grid min-w-0 gap-5 p-6">
          <h2 className="text-lg font-semibold tracking-tight">{t("detail.summaryTitle")}</h2>

          {/* BR-2: the referral fee partners read before submitting. */}
          {showFee ? (
            <section id="terms" aria-labelledby="fee-title" className="-mt-2 grid gap-1">
              <div className="flex items-center justify-between gap-3">
                <h3 id="fee-title" className="text-xs font-medium text-muted-foreground">{t("fee.title")}</h3>
                {canWrite ? (
                  <Link href={editTermsHref} className="rounded-sm text-xs font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                    {fee ? t("fee.edit") : t("nudge.ctaFee")}
                  </Link>
                ) : null}
              </div>
              {fee ? (
                <>
                  <p className="text-2xl font-semibold tracking-tight text-success tabular-nums break-words">{f.money(fee.minor, fee.currency, { whole: fee.minor % 100 === 0 })}</p>
                  {feeTerms ? <p className="text-sm whitespace-pre-line text-muted-foreground [overflow-wrap:anywhere]">{feeTerms}</p> : null}
                </>
              ) : (
                <p className="text-sm font-medium">{t("detail.noFee")}</p>
              )}
            </section>
          ) : null}

          <dl className={cn("grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm", showFee && "border-t border-border/60 pt-4")}>
            {facts.map((d) => (
              <div key={d.label} className="contents">
                <dt className="text-muted-foreground">{d.label}</dt>
                <dd className={cn("text-right font-medium break-words", d.className)}>{d.value}</dd>
              </div>
            ))}
          </dl>

          <section aria-labelledby="req-title" className="grid gap-2 border-t border-border/60 pt-4">
            <h3 id="req-title" className="text-xs font-medium text-muted-foreground">{t("detail.requirements")}</h3>
            <SkillChips skills={job.required_skills} emphasis />
            {job.preferred_skills.length ? (
              <div className="mt-1 grid gap-1.5">
                <p className="text-xs text-muted-foreground">{t("detail.niceToHave")}</p>
                <SkillChips skills={job.preferred_skills} />
              </div>
            ) : null}
          </section>

          <div className="grid gap-3">
            {job.description ? (
              <details className={disclosure}>
                <summary className={disclosureSummary}>
                  {t("detail.description")}
                  <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <MarkdownText text={job.description} className="mt-3 text-[15px]" />
              </details>
            ) : null}

            {/* What partners can see before anyone is submitted */}
            <details className={disclosure}>
              <summary className={disclosureSummary}>
                {t("detail.visibilityTitle")}
                <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              {job.accepts_external_referrals ? (
                <ul className="mt-3 grid gap-1">
                  {visibility.map((v) => (
                    <li key={v.label} className="flex items-center gap-2.5 py-1 text-sm">
                      {v.shown ? <Eye className="size-4 shrink-0 text-success" aria-hidden /> : <EyeOff className="size-4 shrink-0 text-muted-foreground" aria-hidden />}
                      <span className={cn("min-w-0 flex-1", !v.shown && "text-muted-foreground")}>{v.label}</span>
                      {!v.shown ? <span className="text-xs text-muted-foreground">{t("detail.hidden")}</span> : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                  <EyeOff className="size-4 shrink-0" aria-hidden /> {t("detail.visibilityClosed")}
                </p>
              )}
            </details>
          </div>
        </Panel>
      </div>
    </div>
  );
}
