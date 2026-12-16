"use client";

import { feeAmount } from "@/lib/money/referral-fee";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowRight, Bookmark, BookmarkCheck, Building2, CheckCircle2, CircleAlert, Info, Lock, MapPin, RotateCcw, ThumbsDown, User, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { KpiTile } from "@/components/shared/kpi-tile";
import { SkillChips } from "@/components/shared/skill-chips";
import { Disclosure } from "@/components/shared/disclosure";
import { MarkdownText } from "@/components/shared/markdown-text";
import { BAND, type REFERRAL_STATUS, type ARRANGEMENT, type CONTRACT, type SENIORITY } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { setMatchTriage } from "../actions";
import { DISMISS_REASONS, type DismissReason, type TriageState } from "../triage";
import type { ScoreBand } from "../domain/engine";
import { MatchScore } from "./match-score";
import { useFormatter, useGlobalT, useT } from "@/i18n/client";
import { evidenceText, type StoredEvidence } from "../evidence";
import { InternalBadge, OwnJobBadge } from "./internal-badge";
import { PartnerReputation } from "@/features/ratings/components/partner-reputation";
import type { OrgReputationSummary } from "@/features/ratings/queries";

type Evidence = StoredEvidence;
export type OpportunityView = {
  match_id: string;
  candidate_id: string;
  candidate_name: string;
  candidate_headline: string | null;
  job_id: string;
  job_title: string;
  job_org_name: string;
  client_label: string;
  seniority: keyof typeof SENIORITY | null;
  work_arrangement: keyof typeof ARRANGEMENT;
  contract_type: keyof typeof CONTRACT;
  location: string | null;
  description: string | null;
  required_skills: string[];
  preferred_skills: string[];
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string | null;
  // referral-fee-pivot BR-7 (get_opportunities): the partner's referral fee; null on own-job rows.
  referral_fee_minor: number | null;
  referral_fee_currency: string | null;
  referral_fee_terms: string | null;
  /** Set only after the fee changed. */
  referral_fee_updated_at: string | null;
  score: number;
  /** Color band of the score (server). */
  score_band: ScoreBand;
  band: keyof typeof BAND;
  reasons: Evidence[];
  gaps: Evidence[];
  blockers: Evidence[];
  model_version: string;
  refreshed_at: string;
  matched_at: string;
  job_posted_at: string;
  referral_id: string | null;
  referral_status: keyof typeof REFERRAL_STATUS | null;
  /** A referral for this match is still open (server). */
  submitted: boolean;
  triage_state: TriageState;
  dismiss_reason: DismissReason | null;
  is_new: boolean;
  internal: boolean;
  /** internal-matching: the job is the viewer's own (no referral, no fee/share; full job info). */
  is_internal: boolean;
  /** partner-ratings: the job's org. Not yet returned by get_opportunities; reputation shows once it is. */
  job_org_id?: string | null;
  /** partner-ratings BR-7: the job org's compact reputation, attached server-side on partner rows. */
  job_org_reputation?: OrgReputationSummary | null;
};


/** "CA$5,000" with whole units when the amount is round. */
/** BR-7: "CA$5,000 referral fee" — what the partner pays the sourcing recruiter directly. Nothing on own jobs. */
export function FeeChip({ opp, className }: { opp: Pick<OpportunityView, "referral_fee_minor" | "referral_fee_currency">; className?: string }) {
  const t = useT("opportunities");
  const f = useFormatter();
  if (opp.referral_fee_minor === null || !opp.referral_fee_currency) return null;
  return (
    <span className={cn("inline-flex items-center rounded-full bg-success/10 px-2.5 py-0.5 text-xs font-semibold text-success tabular-nums", className)} title={t("fee.title")}>
      {t("fee.chip", { amount: feeAmount(f, opp.referral_fee_minor, opp.referral_fee_currency) })}
    </span>
  );
}

export function NewDot() {
  const t = useT("opportunities");
  return <span className="rounded-full bg-foreground px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-background">{t("card.new")}</span>;
}

function EvidenceList({ items, icon: Icon, className, empty }: { items: Evidence[]; icon: typeof CheckCircle2; className: string; empty: string }) {
  const tg = useGlobalT();
  if (!items.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="grid gap-2">
      {items.map((e, i) => (
        <li key={i} className="flex items-start gap-2 text-sm">
          <Icon className={`mt-0.5 size-4 shrink-0 ${className}`} aria-hidden />
          <span>{evidenceText(e, tg)}</span>
        </li>
      ))}
    </ul>
  );
}

// --- Skill chips -------------------------------------------------------------------------------
// The engine reports skill overlap as evidence ("Missing required skills: a, b"). Read it back so the
// panel can show chips instead of sentences. Works for keyed (v2) and English-only (v1) rows.
const SKILL_KEYS = new Set(["requiredSkillsMatched", "requiredSkillsMissing", "preferredSkills"]);
const SKILL_PREFIXES: Record<string, string> = {
  requiredSkillsMatched: "Matches required skills: ",
  requiredSkillsMissing: "Missing required skills: ",
  preferredSkills: "Also has: ",
};
function skillsFrom(items: StoredEvidence[], key: string): Set<string> {
  const e = items.find((x) => x.key === key || (!x.key && x.label.startsWith(SKILL_PREFIXES[key])));
  if (!e) return new Set();
  const raw = e.vars?.skills !== undefined ? String(e.vars.skills) : e.label.slice(SKILL_PREFIXES[key].length);
  return new Set(raw.replace(/\s\+\d+ more$/, "").split(", ").filter(Boolean));
}
const isSkillEvidence = (e: StoredEvidence) =>
  (e.key ? SKILL_KEYS.has(e.key) : Object.values(SKILL_PREFIXES).some((p) => e.label.startsWith(p)));

/** Full explanation of one match. Rendered in the split-view panel, or in a sheet where there's no panel. */
function MatchDetail({ opp, orgSlug, headerAction, inPanel = false }: { opp: OpportunityView; orgSlug: string; headerAction?: React.ReactNode; inPanel?: boolean }) {
  const t = useT("opportunities");
  const tg = useGlobalT();
  const f = useFormatter();
  const submitted = opp.submitted;
  const canAct = !submitted && opp.band !== "not_eligible";
  const own = opp.is_internal;
  const salary =
    opp.salary_min !== null || opp.salary_max !== null
      ? `${f.money(opp.salary_min, opp.salary_currency ?? "CAD", { whole: true, code: true })} – ${f.money(opp.salary_max, opp.salary_currency ?? "CAD", { whole: true, code: true })}`
      : tg("common.notShared");

  const missingRequired = skillsFrom(opp.gaps, "requiredSkillsMissing");
  const hasRequired = new Set(opp.required_skills.filter((s) => !missingRequired.has(s)));
  const hasPreferred = skillsFrom(opp.reasons, "preferredSkills");
  const strengths = opp.reasons.filter((e) => !isSkillEvidence(e));
  const gaps = opp.gaps.filter((e) => !isSkillEvidence(e));

  return (
    // grid-cols-1 = minmax(0, 1fr): truncated lines must not widen the panel.
    <div className={cn("grid grid-cols-1 gap-6", !(canAct || (submitted && opp.referral_id)) && "pb-6 lg:pb-7")}>
      {/* Header: score + role, one line of context, who it's for */}
      <header className="flex items-start gap-4">
        <span className="shrink-0 cursor-help" title={t("panel.scoreInfo", { time: f.relative(opp.refreshed_at) })}>
          <MatchScore score={opp.score} band={opp.score_band} size="2xl" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-semibold leading-tight tracking-tight">{opp.job_title}</h2>
          <p className="mt-1 flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
            <span className="truncate">{own ? opp.client_label : `${opp.job_org_name} · ${opp.client_label}`}</span>
            {own ? <OwnJobBadge /> : opp.internal ? <InternalBadge org={opp.job_org_name} /> : null}
            {!own && opp.job_org_id ? <PartnerReputation orgSlug={orgSlug} orgId={opp.job_org_id} orgName={opp.job_org_name} summary={opp.job_org_reputation} /> : null}
          </p>
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <span className="inline-flex min-w-0 items-center gap-1 text-muted-foreground">
              <User className="size-3.5 shrink-0" aria-hidden />
              <span className="truncate">{opp.candidate_name}</span>
            </span>
          </p>
        </div>
        {headerAction}
      </header>

      {/* Key numbers. Own jobs carry no fee or share (internal-matching BR-6). */}
      {own ? (
        <div className="grid grid-cols-2 gap-2">
          <KpiTile size="compact" label={t("panel.match")} wrap value={tg(`labels.band.${opp.band}`)} />
          <KpiTile size="compact" label={t("panel.posted")} wrap value={f.relative(opp.job_posted_at)} />
        </div>
      ) : (
      <div className="grid gap-2">
        <div className="grid grid-cols-2 gap-2">
          <KpiTile
            size="compact"
            label={t("fee.title")}
            wrap
            value={opp.referral_fee_minor !== null && opp.referral_fee_currency ? feeAmount(f, opp.referral_fee_minor, opp.referral_fee_currency) : "—"}
            valueTone={opp.referral_fee_minor !== null ? "success" : undefined}
          />
          <KpiTile size="compact" label={t("panel.posted")} wrap value={f.relative(opp.job_posted_at)} />
        </div>
        <p className="rounded-2xl bg-muted/40 px-3 py-2.5 text-sm text-pretty [overflow-wrap:anywhere]">
          <span className="font-medium">{t("fee.conditions")}</span> {opp.referral_fee_terms?.trim() ? opp.referral_fee_terms : t("fee.noConditions")}
        </p>
        {opp.referral_fee_updated_at ? <p className="text-xs text-muted-foreground">{t("fee.updated", { date: f.date(opp.referral_fee_updated_at) })}</p> : null}
        <p className="text-xs text-muted-foreground">{t("fee.direct", { partner: opp.job_org_name })}</p>
      </div>
      )}

      {/* Skills */}
      <section className="grid gap-2.5">
        <h3 className="text-sm font-semibold">{t("panel.skills")}</h3>
        <SkillChips skills={opp.required_skills} has={hasRequired} missing={missingRequired} />
        {opp.preferred_skills.length ? (
          <>
            <h4 className="mt-1 text-xs font-medium text-muted-foreground">{t("panel.niceToHave")}</h4>
            <SkillChips skills={opp.preferred_skills} has={hasPreferred} missing={new Set()} />
          </>
        ) : null}
      </section>

      {/* Fit */}
      {strengths.length || gaps.length || opp.blockers.length ? (
        <section className="grid gap-5">
          {strengths.length ? (
            <div className="grid content-start gap-2">
              <h3 className="text-sm font-semibold">{t("panel.strengths")}</h3>
              <EvidenceList items={strengths} icon={CheckCircle2} className="text-success" empty="" />
            </div>
          ) : null}
          <div className="grid content-start gap-2">
            <h3 className="text-sm font-semibold">{t("panel.gaps")}</h3>
            <EvidenceList items={[...opp.blockers, ...gaps]} icon={CircleAlert} className="text-attention" empty={t("panel.noGaps")} />
          </div>
        </section>
      ) : null}

      {/* Role details */}
      <section className="grid gap-3">
        <h3 className="text-sm font-semibold">{t("panel.details")}</h3>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          <div><dt className="text-xs text-muted-foreground">{t("sheet.seniority")}</dt><dd className="mt-0.5 font-medium">{opp.seniority ? tg(`labels.seniority.${opp.seniority}`) : "—"}</dd></div>
          <div><dt className="text-xs text-muted-foreground">{t("sheet.contract")}</dt><dd className="mt-0.5 font-medium">{tg(`labels.contract.${opp.contract_type}`)}</dd></div>
          <div><dt className="text-xs text-muted-foreground">{t("panel.workSetup")}</dt><dd className="mt-0.5 font-medium">{tg(`labels.arrangement.${opp.work_arrangement}`)}{opp.location ? ` · ${opp.location}` : ""}</dd></div>
          <div><dt className="text-xs text-muted-foreground">{t("sheet.compensation")}</dt><dd className="mt-0.5 font-medium">{salary}</dd></div>
        </dl>
        {opp.description ? (
          <Disclosure summary={t("panel.description")}><MarkdownText text={opp.description} /></Disclosure>
        ) : (
          <p className="text-xs text-muted-foreground">{own ? t("ownJob.noDescription") : t("sheet.descriptionHidden")}</p>
        )}
        {own ? (
          <Link href={`/workspace/${orgSlug}/jobs/${opp.job_id}`} className="text-sm font-medium underline-offset-4 hover:underline">
            {t("ownJob.openJob")}
          </Link>
        ) : null}
      </section>

      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Lock className="size-3.5 shrink-0" aria-hidden />
        {own ? t("ownJob.private") : t("panel.private")}
      </p>

      {/* Sticky actions */}
      {canAct || (submitted && opp.referral_id) ? (
        <div className={cn("sticky bottom-0 flex items-center gap-2 border-t border-border/60 bg-card py-4", inPanel ? "-mx-6 px-6 lg:-mx-7 lg:px-7" : "-mx-6 px-6")}>
          {canAct && own ? <TriageActions opp={opp} orgSlug={orgSlug} shortlist /> : canAct ? <TriageActions opp={opp} orgSlug={orgSlug} compact /> : null}
          {canAct && !own && opp.triage_state !== "dismissed" ? (
            <Button className="ml-auto flex-1" asChild>
              <Link href={`/workspace/${orgSlug}/opportunities/${opp.match_id}`}>{t("card.reviewSubmit")} <ArrowRight className="size-4" aria-hidden /></Link>
            </Button>
          ) : null}
          {submitted && opp.referral_id ? (
            <Button variant="outline" className="flex-1" asChild>
              <Link href={`/workspace/${orgSlug}/referrals/${opp.referral_id}`}>{tg(`labels.referralStatus.${opp.referral_status!}`)}</Link>
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** "Why this match" for the candidate page, which has no split-view panel: the same detail, in a sheet. */
function MatchSheet({ opp, orgSlug, triggerVariant }: { opp: OpportunityView; orgSlug: string; triggerVariant: "ghost" | "outline" }) {
  const t = useT("opportunities");
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant={triggerVariant} size="icon" aria-label={t("sheet.trigger")} title={t("sheet.trigger")}>
          <Info className="size-4" aria-hidden />
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full overflow-y-auto px-6 pt-6 sm:max-w-lg">
        <SheetHeader className="sr-only">
          <SheetTitle>{opp.job_title}</SheetTitle>
          <SheetDescription>{t("sheet.description", { client: opp.client_label, org: opp.job_org_name, candidate: opp.candidate_name })}</SheetDescription>
        </SheetHeader>
        <MatchDetail opp={opp} orgSlug={orgSlug} />
      </SheetContent>
    </Sheet>
  );
}

/**
 * Split-view detail panel: sits beside the list (not over it) on large screens, full screen on
 * small ones. The open match lives in the URL (`?match=`), so it survives reloads and can be shared.
 */
export function MatchPanel({ opp, orgSlug, closeHref }: { opp: OpportunityView; orgSlug: string; closeHref: string }) {
  const t = useT("opportunities");
  const router = useRouter();
  const ref = useRef<HTMLElement>(null);
  const [closing, setClosing] = useState(false);
  const close = useCallback(() => {
    // Play the exit animation, then drop `?match=` (the list column then widens back smoothly).
    setClosing(true);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => router.replace(closeHref, { scroll: false }), reduced ? 0 : 200);
  }, [closeHref, router]);
  useEffect(() => {
    ref.current?.scrollTo({ top: 0, behavior: "smooth" });
    ref.current?.focus({ preventScroll: true });
  }, [opp.match_id]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);
  return (
    <aside
      ref={ref}
      tabIndex={-1}
      aria-label={t("sheet.trigger")}
      data-state={closing ? "closing" : "open"}
      className="match-panel fixed inset-2 z-40 overflow-y-auto rounded-[2rem] border border-border/60 bg-card px-6 pt-6 shadow-xl outline-none lg:static lg:inset-auto lg:z-auto lg:max-h-[calc(100dvh_-_var(--page-header-h,5.5rem)_-_2.5rem)] lg:w-[28.25rem] lg:shadow-sm lg:px-7 lg:pt-7"
    >
      {/* Keyed so switching matches cross-fades the content instead of replaying the whole entrance. */}
      <div key={opp.match_id} className="match-panel-content">
        <MatchDetail
          opp={opp}
          orgSlug={orgSlug}
          inPanel
          headerAction={
            <Button variant="outline" size="icon" className="shrink-0" onClick={close} aria-label={t("panel.close")}>
              <X className="size-4" aria-hidden />
            </Button>
          }
        />
      </div>
    </aside>
  );
}

/** Save / Not a fit / Restore. Private to your organization; the hiring recruiter never sees it. */
export function TriageActions({
  opp,
  orgSlug,
  compact = false,
  shortlist = false,
}: {
  opp: OpportunityView;
  orgSlug: string;
  /** Icon-only buttons (labels in tooltip + aria-label). */
  compact?: boolean;
  /** Own-job match (internal-matching BR-5): "Save to shortlist" is the labelled main action; "Not a fit" stays an icon. */
  shortlist?: boolean;
}) {
  const t = useT("opportunities");
  const tg = useGlobalT();
  const [pending, start] = useTransition();
  const first = opp.candidate_name.split(" ")[0];
  const run = (state: TriageState, reason: DismissReason | null, message: string) =>
    start(async () => {
      const r = await setMatchTriage(orgSlug, { matchId: opp.match_id, state, reason });
      if (!r.ok) toast.error(r.error);
      else
        toast.success(message, {
          action: state !== opp.triage_state ? { label: tg("common.actions.undo"), onClick: () => void setMatchTriage(orgSlug, { matchId: opp.match_id, state: opp.triage_state, reason: opp.dismiss_reason }) } : undefined,
        });
    });

  if (opp.triage_state === "dismissed") {
    return (
      <Button variant="ghost" size={compact ? "icon" : "sm"} disabled={pending} onClick={() => run(null, null, t("triage.restored"))} aria-label={compact ? t("triage.restore") : undefined} title={compact ? t("triage.restore") : undefined} className="relative z-10">
        <RotateCcw className="size-4" aria-hidden /> {compact ? null : t("triage.restore")}
      </Button>
    );
  }
  if (shortlist) {
    return (
      <>
        {opp.triage_state === "saved" ? (
          <Button variant="outline" size="sm" disabled={pending} onClick={() => run(null, null, t("triage.unsaved"))} aria-label={t("triage.unsaveAria", { name: first, job: opp.job_title })} className="relative z-10">
            <BookmarkCheck className="size-4 fill-current" aria-hidden /> {t("ownJob.shortlisted")}
          </Button>
        ) : (
          <Button size="sm" disabled={pending} onClick={() => run("saved", null, t("ownJob.shortlistedToast", { name: first }))} aria-label={t("ownJob.shortlistAria", { name: first, job: opp.job_title })} className="relative z-10">
            <Bookmark className="size-4" aria-hidden /> {t("ownJob.shortlist")}
          </Button>
        )}
        <NotFitMenu opp={opp} first={first} compact pending={pending} onPick={(key) => run("dismissed", key, t("triage.dismissedToast"))} />
      </>
    );
  }
  return (
    <>
      {opp.triage_state === "saved" ? (
        <Button variant="ghost" size={compact ? "icon" : "sm"} disabled={pending} onClick={() => run(null, null, t("triage.unsaved"))} aria-label={t("triage.unsaveAria", { name: first, job: opp.job_title })} title={compact ? t("triage.saved") : undefined} className="relative z-10">
          <BookmarkCheck className="size-4 fill-current" aria-hidden /> {compact ? null : t("triage.saved")}
        </Button>
      ) : (
        <Button variant="ghost" size={compact ? "icon" : "sm"} disabled={pending} onClick={() => run("saved", null, t("triage.savedToast", { name: first }))} aria-label={t("triage.saveAria", { name: first, job: opp.job_title })} title={compact ? t("triage.save") : undefined} className="relative z-10">
          <Bookmark className="size-4" aria-hidden /> {compact ? null : t("triage.save")}
        </Button>
      )}
      <NotFitMenu opp={opp} first={first} compact={compact} pending={pending} onPick={(key) => run("dismissed", key, t("triage.dismissedToast"))} />
    </>
  );
}

function NotFitMenu({ opp, first, compact, pending, onPick }: { opp: OpportunityView; first: string; compact: boolean; pending: boolean; onPick: (key: DismissReason) => void }) {
  const t = useT("opportunities");
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size={compact ? "icon" : "sm"} disabled={pending} aria-label={t("triage.notFitAria", { name: first, job: opp.job_title })} title={compact ? t("triage.notFit") : undefined} className="relative z-10">
          <ThumbsDown className="size-4" aria-hidden /> {compact ? null : t("triage.notFit")}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">{t("triage.why")}</DropdownMenuLabel>
        {DISMISS_REASONS.map((key) => (
          <DropdownMenuItem key={key} onSelect={() => onPick(key)}>
            {t(`dismissReasons.${key}`)}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * One candidate × job match, shown as a row in the candidate's "Matches" tab: the job is the
 * headline and "Why this match" opens the detail in a sheet (that page has no split-view panel).
 */
export function OpportunityCard({
  opp,
  orgSlug,
}: {
  opp: OpportunityView;
  orgSlug: string;
  /** The candidate page passes this; it is the only layout left. */
  context?: "candidate";
}) {
  const t = useT("opportunities");
  const tg = useGlobalT();
  const submitted = opp.submitted;
  const canAct = !submitted && opp.band !== "not_eligible";

  return (
    // Container query: the row layout follows the card's own width.
    <article className={cn("@container rounded-2xl px-3 py-3 transition-colors hover:bg-muted/50", opp.triage_state === "dismissed" && "opacity-70")}>
      <div className="flex flex-col gap-4 @4xl:flex-row @4xl:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-4">
          <MatchScore score={opp.score} band={opp.score_band} size="lg" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-[15px] font-semibold">{opp.job_title}</h3>
              {opp.is_new && canAct ? <NewDot /> : null}
              {opp.is_internal ? <OwnJobBadge /> : <FeeChip opp={opp} />}
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1"><Building2 className="size-3.5" aria-hidden />{opp.is_internal ? opp.client_label : t("card.via", { client: opp.client_label, org: opp.job_org_name })}</span>
              {!opp.is_internal && opp.internal ? <InternalBadge org={opp.job_org_name} /> : null}
              {!opp.is_internal && opp.job_org_id ? <PartnerReputation orgSlug={orgSlug} orgId={opp.job_org_id} orgName={opp.job_org_name} summary={opp.job_org_reputation} /> : null}
              <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" aria-hidden />{tg(`labels.arrangement.${opp.work_arrangement}`)}{opp.location ? ` · ${opp.location}` : ""}</span>
            </p>
            {opp.triage_state === "dismissed" && opp.dismiss_reason ? (
              <p className="mt-1 text-xs text-muted-foreground">{t("card.dismissedReason", { reason: t(`dismissReasons.${opp.dismiss_reason}`) })}</p>
            ) : null}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 @4xl:justify-end">
          {submitted && opp.referral_id ? (
            <Button variant="outline" size="sm" asChild>
              <Link href={`/workspace/${orgSlug}/referrals/${opp.referral_id}`}>{tg(`labels.referralStatus.${opp.referral_status!}`)}</Link>
            </Button>
          ) : null}
          {canAct ? <TriageActions opp={opp} orgSlug={orgSlug} compact={!opp.is_internal} shortlist={opp.is_internal} /> : null}
          <MatchSheet opp={opp} orgSlug={orgSlug} triggerVariant={submitted || canAct ? "ghost" : "outline"} />
          {canAct && !opp.is_internal && opp.triage_state !== "dismissed" ? (
            <Button size="sm" asChild>
              <Link href={`/workspace/${orgSlug}/opportunities/${opp.match_id}`}>{t("card.reviewSubmit")}</Link>
            </Button>
          ) : null}
        </div>
      </div>
    </article>
  );
}
