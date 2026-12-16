import Link from "next/link";
import { redirect } from "next/navigation";
import { Inbox, Sparkles } from "lucide-react";
import { getRequestContext } from "@/server/auth/context";
import { OpportunitiesRestricted, isPartnerRestricted } from "@/features/network-rules/components/restricted-states";
import { MATCH_SCOPES, compareReferralFee, listOpportunities, needsDecision, parseMatchScope, type MatchScope, type Opportunity } from "@/features/matching/queries";
import { countReferralsByCandidate, type CandidateReferralStats } from "@/features/candidates/queries";
import { MarkSeen } from "@/features/matching/components/mark-seen";
import { MatchPanel, type OpportunityView } from "@/features/matching/components/opportunity-card";
import { feeAmount } from "@/lib/money/referral-fee";
import { JobMatchRow } from "@/features/matching/components/job-match-row";
import { PageHeader } from "@/components/shared/page-header";
import { SegmentedNav } from "@/components/shared/segmented-nav";
import { LinkMenu } from "@/components/shared/link-menu";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { getFormatter, getGlobalT, getT } from "@/i18n/server";
import type { Formatter } from "@/i18n/format";
import type { GlobalTranslator, Translator } from "@/i18n/translate";
import { cn } from "@/lib/utils";
import { RefreshCw } from "lucide-react";
import { InternalBadge, OwnJobBadge } from "@/features/matching/components/internal-badge";
import { getOrgReputationSummaries, type OrgReputationSummary } from "@/features/ratings/queries";
import { PartnerReputation } from "@/features/ratings/components/partner-reputation";

export async function generateMetadata() {
  return { title: (await getT("opportunities"))("title") };
}

type T = Translator<"opportunities">;

// Labels live in `opportunities.views.<key>`, `.sorts.<key>` and `.groupBy.<key>`.
// Submitted matches are not a view: once sent, a match becomes a referral and lives in Referrals sent.
const VIEWS = [{ key: "review" }, { key: "saved" }, { key: "dismissed" }, { key: "not_eligible" }] as const;
type ViewKey = (typeof VIEWS)[number]["key"];

const SORTS = [{ key: "fit" }, { key: "fee" }] as const;
type SortKey = (typeof SORTS)[number]["key"];

const GROUPS = [{ key: "job" }, { key: "candidate" }] as const;
type GroupKey = (typeof GROUPS)[number]["key"];

function inView(o: Opportunity, view: ViewKey) {
  switch (view) {
    case "review":
      return needsDecision(o) && o.triage_state !== "saved";
    case "saved":
      return needsDecision(o) && o.triage_state === "saved";
    case "dismissed":
      return o.band !== "not_eligible" && !o.referral_id && o.triage_state === "dismissed";
    case "not_eligible":
      return o.band === "not_eligible";
  }
}

const pick = <T extends readonly { key: string }[]>(list: T, v: unknown, fallback: T[number]["key"]) =>
  (list.find((x) => x.key === v)?.key ?? fallback) as T[number]["key"];

export default async function OpportunitiesPage({ params, searchParams }: PageProps<"/workspace/[orgSlug]/opportunities">) {
  const { orgSlug } = await params;
  const sp = await searchParams;
  // The old "Submitted" tab moved to Referrals sent.
  if (sp.view === "submitted") redirect(`/workspace/${orgSlug}/referrals?tab=sent`);
  const ctx = await getRequestContext(orgSlug);
  const [t, tg, f] = await Promise.all([getT("opportunities"), getGlobalT(), getFormatter()]);
  // N10 S20-c: partner activity paused (hold / rules not accepted): no match lookup at all.
  if (isPartnerRestricted(ctx)) return <OpportunitiesRestricted ctx={ctx} title={t("title")} />;
  const candidate = typeof sp.candidate === "string" ? sp.candidate : undefined;
  const jobFilter = typeof sp.job === "string" ? sp.job : undefined;
  // `band` is the pre-inbox parameter; keep old links working.
  const legacyView = sp.band === "not_eligible" ? "not_eligible" : undefined;
  const view = pick(VIEWS, sp.view ?? legacyView, "review") as ViewKey;
  // BR-7: "earnings" became "referral fee"; old links keep working.
  const sort = pick(SORTS, sp.sort === "earnings" ? "fee" : sp.sort, "fit") as SortKey;
  const group = pick(GROUPS, sp.group, "job") as GroupKey;
  // internal-matching BR-6: all jobs, partners' jobs only, or the org's own jobs only.
  const scope = parseMatchScope(sp.scope);

  const [allRaw, activeCandidates] = await Promise.all([
    listOpportunities(ctx, { candidateId: candidate, scope }),
    ctx.db.from("candidates").select("id", { count: "exact", head: true }).eq("organization_id", ctx.organizationId).eq("status", "active_for_matching"),
  ]);
  // `?job=` (from the dashboard) narrows the page to one partner job.
  const all = jobFilter ? allRaw.filter((o) => o.job_id === jobFilter) : allRaw;
  const hasActive = (activeCandidates.count ?? 0) > 0;
  const counts = Object.fromEntries(VIEWS.map((v) => [v.key, all.filter((o) => inView(o, v.key)).length])) as Record<ViewKey, number>;

  // BR-7 "Referral fee": highest amount first, then currency; own-job rows (no fee) last.
  const viewRows = (all.filter((o) => inView(o, view)) as unknown as OpportunityView[]).sort((a, b) => (sort === "fee" ? compareReferralFee(a, b) : b.score - a.score));

  // partner-ratings BR-7: one batched reputation lookup for the partner orgs on screen (never own jobs).
  const selectedRaw = typeof sp.match === "string" ? (all.find((o) => o.match_id === sp.match) as unknown as OpportunityView | undefined) : undefined;
  const partnerOrgIds = [...new Set([...viewRows, ...(selectedRaw ? [selectedRaw] : [])].filter((o) => !o.is_internal && o.job_org_id).map((o) => o.job_org_id!))];
  const reputation = await getOrgReputationSummaries(ctx, partnerOrgIds).catch(() => new Map<string, OrgReputationSummary>());
  const withRep = (o: OpportunityView): OpportunityView => (!o.is_internal && o.job_org_id ? { ...o, job_org_reputation: reputation.get(o.job_org_id) ?? null } : o);
  const rows = viewRows.map(withRep);

  const byCandidate = group === "candidate" && !candidate && !jobFilter;
  const referralStats = byCandidate ? await countReferralsByCandidate(ctx, [...new Set(rows.map((o) => o.candidate_id))]) : new Map<string, CandidateReferralStats>();

  const unseen = rows.filter((o) => o.is_new).map((o) => o.match_id);

  const base = `/workspace/${orgSlug}/opportunities`;
  const qs = (patch: Record<string, string | undefined>) => {
    const next = { scope, view, sort, group, ...(candidate ? { candidate } : {}), ...(jobFilter ? { job: jobFilter } : {}), ...patch };
    const defaults: Record<string, string> = { scope: "all", view: "review", sort: "fit", group: "job" };
    const entries = Object.entries(next).filter(([k, v]) => v && defaults[k] !== v) as [string, string][];
    return entries.length ? `${base}?${new URLSearchParams(entries)}` : base;
  };

  // Split view: `?match=<id>` opens that match's details beside the list. Filters/tabs drop it (qs omits it).
  const selectedId = typeof sp.match === "string" ? sp.match : undefined;
  const selected = selectedId && selectedRaw ? withRep(selectedRaw) : undefined;
  const detail: Detail = (o) => ({
    detailHref: o.match_id === selected?.match_id ? qs({}) : qs({ match: o.match_id }),
    selected: o.match_id === selected?.match_id,
  });

  return (
    // One shrinkable track below lg: the toolbar and card headers can't widen the page at 375px (AC-72).
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
    <PageHeader title={t("title")} description={t("description")} />
    {/* The panel column animates between 0 and its width, so the list narrows/widens smoothly. */}
    <div
      className={cn(
        "grid grid-cols-[minmax(0,1fr)] lg:items-start lg:transition-[grid-template-columns] lg:duration-500 lg:ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
        selected ? "lg:grid-cols-[minmax(0,1fr)_30rem]" : "lg:grid-cols-[minmax(0,1fr)_0rem]",
      )}
    >
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-6">
      <MarkSeen orgSlug={orgSlug} ids={unseen} />

      {jobFilter ? (
        <p className="text-sm text-muted-foreground">
          {t("filteredByJob")} <Link href={qs({ job: undefined, match: undefined })} className="font-medium text-foreground underline-offset-4 hover:underline">{tg("common.actions.showAll")}</Link>
        </p>
      ) : null}
      {candidate ? (
        <p className="text-sm text-muted-foreground">
          {t("filteredByCandidate")} <Link href={qs({ candidate: undefined, match: undefined })} className="font-medium text-foreground underline-offset-4 hover:underline">{tg("common.actions.showAll")}</Link>
        </p>
      ) : null}

      {/* One bar: status tabs on a baseline, filters on the right (under the tabs on phones). */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between md:border-b md:border-border">
          <SegmentedNav
            variant="underline"
            className="max-w-full min-w-0 border-b border-border md:border-b-0"
            label={t("statusNav")}
            active={view}
            segments={VIEWS.map((v) => ({ key: v.key, label: t(`views.${v.key}.label`), href: qs({ view: v.key }), count: counts[v.key] || undefined }))}
          />
          {/* Phones: one row that scrolls sideways; from md up it sits right of the tabs. */}
          <div className="-mx-1 flex max-w-full min-w-0 items-center gap-2 overflow-x-auto px-1 [scrollbar-width:none] md:pb-2">
            <LinkMenu label={t("scope.label")} items={MATCH_SCOPES.map((k) => ({ key: k, label: t(`scope.${k}`), href: qs({ scope: k, match: undefined }) }))} current={scope} align="end" />
            {/* Grouping only matters with more than one candidate or job in play. */}
            {rows.length > 1 && !candidate && !jobFilter ? (
              <LinkMenu label={t("controls.groupBy")} items={GROUPS.map((g) => ({ key: g.key, label: t(`groupBy.${g.key}`), href: qs({ group: g.key }) }))} current={group} align="end" />
            ) : null}
            {rows.length > 1 ? (
              <LinkMenu label={t("controls.sort")} items={SORTS.map((o) => ({ key: o.key, label: t(`sorts.${o.key}`), href: qs({ sort: o.key }) }))} current={sort} align="end" />
            ) : null}
          </div>
        </div>
        <p className="text-xs text-muted-foreground sm:text-sm">{t(`views.${view}.hint`)}</p>
      </div>

      {rows.length === 0 ? (
        <Empty t={t} view={view} scope={scope} hasActive={hasActive} orgSlug={orgSlug} counts={counts} qs={qs} hasAny={all.length > 0} />
      ) : (
        byCandidate ? (
          <CandidateGroups t={t} f={f} rows={rows} orgSlug={orgSlug} sort={sort} detail={detail} referralStats={referralStats} />
        ) : (
          <JobGroups t={t} tg={tg} f={f} rows={rows} orgSlug={orgSlug} sort={sort} detail={detail} />
        )
      )}
    </div>
    {/* Fixed-width panel inside a clipping column: content never reflows while the column animates. */}
    <div className="min-w-0 lg:sticky lg:top-[calc(var(--page-header-h,5.5rem)_+_1rem)] lg:overflow-hidden lg:py-1 lg:pr-1 lg:pl-6">
      {selected ? <MatchPanel opp={selected} orgSlug={orgSlug} closeHref={qs({})} /> : null}
    </div>
    </div>
    </div>
  );
}

function groupBy(rows: OpportunityView[], key: (o: OpportunityView) => string, sort: SortKey) {
  const map = new Map<string, OpportunityView[]>();
  for (const o of rows) map.set(key(o), [...(map.get(key(o)) ?? []), o]);
  // Rows arrive sorted, so each group's first row is its best by the active sort.
  if (sort === "fee") return [...map.values()].sort((a, b) => compareReferralFee(a[0], b[0]));
  const metric = (items: OpportunityView[]) => Math.max(...items.map((o) => o.score));
  return [...map.values()].sort((a, b) => metric(b) - metric(a));
}

type Detail = (o: OpportunityView) => { detailHref: string; selected: boolean };

function JobGroups({ t, tg, f, rows, orgSlug, sort, detail }: { t: T; tg: GlobalTranslator; f: Formatter; rows: OpportunityView[]; orgSlug: string; sort: SortKey; detail: Detail }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      {groupBy(rows, (o) => o.job_id, sort).map((items) => {
        const j = items[0];
        const own = j.is_internal;
        const meta = [own ? null : j.job_org_name, j.client_label, [tg(`labels.arrangement.${j.work_arrangement}`), j.location].filter(Boolean).join(" · ")].filter(Boolean);
        const fee = !own && j.referral_fee_minor !== null && j.referral_fee_currency ? feeAmount(f, j.referral_fee_minor, j.referral_fee_currency) : null;
        return (
          <section key={j.job_id} aria-label={j.job_title} className="rounded-3xl border border-border/60 bg-card p-2">
            {/* Text on the left, fee on the right: the fee's two lines never push the details down. */}
            <header className="flex items-start justify-between gap-3 px-3 pt-2.5 pb-3 sm:px-4 sm:pt-3">
              <div className="grid min-w-0 gap-1">
                <h3 className="text-base leading-snug font-semibold tracking-tight text-pretty sm:text-lg">{j.job_title}</h3>
                <p className="text-sm text-pretty text-muted-foreground">{meta.join(" · ")}</p>
                <div className="mt-0.5 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">{t("jobGroup.candidates", { count: items.length })}</span>
                  {own ? <OwnJobBadge /> : j.internal ? <InternalBadge org={j.job_org_name} /> : null}
                  {!own && j.job_org_id ? <PartnerReputation orgSlug={orgSlug} orgId={j.job_org_id} orgName={j.job_org_name} summary={j.job_org_reputation} /> : null}
                  {j.referral_fee_updated_at ? (
                    <span className="inline-flex max-w-full items-start gap-1.5 rounded-full bg-info-soft px-2.5 py-0.5 text-xs font-medium whitespace-normal text-info">
                      <RefreshCw className="mt-px size-3.5 shrink-0" aria-hidden />
                      {t("fee.updatedChip", { date: f.date(j.referral_fee_updated_at) })}
                    </span>
                  ) : null}
                </div>
              </div>
              {fee ? (
                <p className="shrink-0 text-right leading-tight">
                  <span className="block text-base font-semibold tabular-nums text-success sm:text-lg">{fee}</span>
                  <span className="block text-xs text-muted-foreground">{t("fee.title")}</span>
                </p>
              ) : own ? (
                <Link href={`/workspace/${orgSlug}/jobs/${j.job_id}`} className="inline-flex min-h-11 shrink-0 items-center text-sm font-medium underline-offset-4 hover:underline sm:min-h-0">
                  {t("ownJob.openJob")}
                </Link>
              ) : null}
            </header>
            <div className="grid grid-cols-[minmax(0,1fr)] gap-0.5 border-t border-border/60 pt-1.5">
              {items.map((o) => <JobMatchRow key={o.match_id} opp={o} orgSlug={orgSlug} {...detail(o)} />)}
            </div>
          </section>
        );
      })}
    </div>
  );
}

/** Same matches, one card per candidate: "where can I place this person?" */
function CandidateGroups({
  t,
  f,
  rows,
  orgSlug,
  sort,
  detail,
  referralStats,
}: {
  t: T;
  f: Formatter;
  rows: OpportunityView[];
  orgSlug: string;
  sort: SortKey;
  detail: Detail;
  referralStats: Map<string, CandidateReferralStats>;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      {groupBy(rows, (o) => o.candidate_id, sort).map((items) => {
        const c = items[0];
        // Highest referral fee among this candidate's partner jobs (amounts in different currencies aren't converted).
        const best = [...items].sort(compareReferralFee)[0];
        const bestAmount = best.referral_fee_minor !== null && best.referral_fee_currency ? feeAmount(f, best.referral_fee_minor, best.referral_fee_currency) : null;
        const refs = referralStats.get(c.candidate_id);
        const refDetail = refs ? [refs.open ? t("candidateGroup.inProgress", { count: refs.open }) : null, refs.hired ? t("candidateGroup.hired", { count: refs.hired }) : null].filter(Boolean).join(" · ") : "";
        return (
          <section key={c.candidate_id} aria-label={c.candidate_name} className="rounded-3xl border border-border/60 bg-card p-2">
            <header className="flex items-start justify-between gap-3 px-3 pt-2.5 pb-3 sm:px-4 sm:pt-3">
              <div className="grid min-w-0 gap-1">
                <h3 className="text-base leading-snug font-semibold tracking-tight text-pretty sm:text-lg">
                  <Link href={`/workspace/${orgSlug}/candidates/${c.candidate_id}`} className="underline-offset-4 hover:underline">{c.candidate_name}</Link>
                </h3>
                <p className="text-sm text-pretty text-muted-foreground">{c.candidate_headline ?? t("card.noHeadline")}</p>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="rounded-full bg-muted px-2 py-0.5 font-medium">{t("candidateGroup.jobs", { count: items.length })}</span>
                  {/* Track record so far: how often this person was already sent out, and how that went. */}
                  {refs ? (
                    <Link href={`/workspace/${orgSlug}/candidates/${c.candidate_id}?tab=referrals`} className="underline-offset-4 hover:text-foreground hover:underline">
                      <span className="font-medium text-foreground">{t("candidateGroup.referrals", { count: refs.total })}</span>
                      {refDetail ? ` · ${refDetail}` : null}
                    </Link>
                  ) : (
                    <span>{t("candidateGroup.noReferrals")}</span>
                  )}
                </div>
              </div>
              {bestAmount ? (
                <p className="shrink-0 text-right leading-tight">
                  <span className="block text-base font-semibold tabular-nums text-success sm:text-lg">{bestAmount}</span>
                  <span className="block text-xs text-muted-foreground">{t("candidateGroup.bestFee")}</span>
                </p>
              ) : null}
            </header>
            <div className="grid grid-cols-[minmax(0,1fr)] gap-0.5 border-t border-border/60 pt-1.5">
              {items.map((o) => <JobMatchRow key={o.match_id} opp={o} orgSlug={orgSlug} subject="job" {...detail(o)} />)}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function Empty({
  t,
  view,
  scope,
  hasActive,
  hasAny,
  orgSlug,
  counts,
  qs,
}: {
  t: T;
  view: ViewKey;
  scope: MatchScope;
  hasActive: boolean;
  hasAny: boolean;
  orgSlug: string;
  counts: Record<ViewKey, number>;
  qs: (p: Record<string, string | undefined>) => string;
}) {
  if (!hasActive) {
    return (
      <EmptyState
        icon={Sparkles}
        title={t("empty.inactive.title")}
        description={t("empty.inactive.description")}
        action={<Button asChild><Link href={`/workspace/${orgSlug}/candidates?status=draft`}>{t("empty.inactive.action")}</Link></Button>}
      />
    );
  }
  const key = view === "review" ? (hasAny ? "caughtUp" : "none") : view;
  const copy =
    key === "none" && scope !== "all"
      ? { title: t(`empty.scope.${scope}.title`), description: t(`empty.scope.${scope}.description`) }
      : { title: t(`empty.${key}.title`), description: t(`empty.${key}.description`) };
  const action =
    view !== "review" && counts.review ? (
      <Button variant="outline" asChild><Link href={qs({ view: "review" })}>{t("empty.reviewCount", { count: counts.review })}</Link></Button>
    ) : view === "review" && counts.saved ? (
      <Button variant="outline" asChild><Link href={qs({ view: "saved" })}>{t("empty.openSaved", { count: counts.saved })}</Link></Button>
    ) : undefined;
  return <EmptyState icon={view === "review" ? Inbox : Sparkles} title={copy.title} description={copy.description} action={action} />;
}
