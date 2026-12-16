import "server-only";
import { cache } from "react";
import { getT } from "@/i18n/server";
import { assertCan, can, type RequestContext } from "@/server/auth/context";
import type { Database } from "@/server/db/database.types";

import { scoreBand, type ScoreBand } from "./domain/engine";
import { isSubmitted } from "./triage";

type OpportunityRow = Database["public"]["Functions"]["get_opportunities"]["Returns"][number];
/** A get_opportunities row plus what the UI shows as-is (decided here, not in the browser). */
export type Opportunity = OpportunityRow & {
  /** A referral for this match is still open (submitted and not closed). */
  submitted: boolean;
  score_band: ScoreBand;
};
export type { StoredEvidence as Evidence } from "./evidence";
import type { StoredEvidence } from "./evidence";

/** internal-matching BR-6: `mine` = own jobs (internal matches), `partners` = other orgs' jobs. */
export const MATCH_SCOPES = ["all", "partners", "mine"] as const;
export type MatchScope = (typeof MATCH_SCOPES)[number];
export const parseMatchScope = (v: unknown): MatchScope =>
  typeof v === "string" && (MATCH_SCOPES as readonly string[]).includes(v) ? (v as MatchScope) : "all";

// One RPC per request per scope for the unfiltered list (layout badge + page share the "all" one).
const fetchAll = cache(async (ctx: RequestContext, scope: MatchScope = "all") => {
  const { data, error } = await ctx.db.rpc("get_opportunities", { p_org: ctx.organizationId, p_scope: scope });
  if (error) throw error;
  return presentRows(data ?? []);
});

// get_opportunities() masks hidden client names with this English placeholder; show it in the viewer's language.
const CONFIDENTIAL_CLIENT = "Confidential client";
async function presentRows(rows: OpportunityRow[]): Promise<Opportunity[]> {
  const label = rows.some((r) => r.client_label === CONFIDENTIAL_CLIENT) ? (await getT("opportunities"))("card.confidentialClient") : null;
  return rows.map((r) => ({
    ...r,
    client_label: label && r.client_label === CONFIDENTIAL_CLIENT ? label : r.client_label,
    submitted: isSubmitted(r),
    score_band: scoreBand(r.score),
  }));
}

export async function listOpportunities(
  ctx: RequestContext,
  opts: { candidateId?: string; matchId?: string; scope?: MatchScope } = {},
) {
  assertCan(ctx, "referrals:submit");
  const scope = opts.scope ?? "all";
  if (!opts.candidateId && !opts.matchId) return fetchAll(ctx, scope);
  const { data, error } = await ctx.db.rpc("get_opportunities", {
    p_org: ctx.organizationId,
    p_candidate: opts.candidateId,
    p_match: opts.matchId,
    p_scope: scope,
  });
  if (error) throw error;
  return presentRows(data ?? []);
}

/** A match needs a decision when it's a real fit, not yet submitted, and not dismissed. */
export const needsDecision = (o: Opportunity) =>
  o.band !== "not_eligible" && !o.referral_id && o.triage_state !== "dismissed";

export async function getJobMatchSummary(ctx: RequestContext, jobId: string) {
  assertCan(ctx, "jobs:read");
  const { data, error } = await ctx.db.rpc("get_job_match_summary", { p_job: jobId });
  if (error) throw error;
  return data?.[0] ?? { strong_count: 0, potential_count: 0, last_refreshed_at: null };
}

/**
 * internal-matching BR-7: the org's own candidates matching one of its own jobs (strong/potential, best first,
 * max 100). Candidates follow the recruiter record scope. Empty when the job isn't active.
 */
export type InternalJobMatch = Database["public"]["Functions"]["get_job_internal_matches"]["Returns"][number];
export async function listJobInternalMatches(ctx: RequestContext, jobId: string): Promise<InternalJobMatch[]> {
  assertCan(ctx, "jobs:read");
  if (!can(ctx, "candidates:read")) return [];
  const { data, error } = await ctx.db.rpc("get_job_internal_matches", { p_job: jobId });
  if (error) throw error;
  return data ?? [];
}

export const asEvidence = (v: unknown): StoredEvidence[] => (Array.isArray(v) ? (v as StoredEvidence[]) : []);

/** Clears the "New" flag. Called after the opportunities page has rendered them once. */
export async function markMatchesSeen(ctx: RequestContext, matchIds: string[]) {
  if (!matchIds.length) return;
  const { error } = await ctx.db.rpc("mark_matches_seen", { p_org: ctx.organizationId, p_matches: matchIds.slice(0, 500) });
  if (error) console.error(JSON.stringify({ evt: "matches.mark_seen_failed", message: error.message.slice(0, 200) }));
}

/** A match waiting in the Suggestions "To review" tab: needs a decision and isn't saved for later. */
export const isToReview = (o: Opportunity) => needsDecision(o) && o.triage_state !== "saved";

/** Suggestions waiting for a decision (sidebar badge). Same set as the Home card and the "To review" tab. */
export async function countOpportunitiesToReview(ctx: RequestContext) {
  if (!can(ctx, "referrals:submit")) return 0;
  try {
    return (await fetchAll(ctx)).filter(isToReview).length;
  } catch {
    return 0;
  }
}

/**
 * referral-fee-pivot BR-3/BR-7: the fee block of a partner opportunity: what the hiring side pays for a hire from a
 * partner referral, its optional conditions, and the version the submit screen must post back (`feeVersion`).
 * All null on own-job (internal) rows. `updatedAt` is set only once the fee changed after it was first published.
 */
export type PartnerFee = {
  feeMinor: number | null;
  currency: string | null;
  terms: string | null;
  version: number | null;
  updatedAt: string | null;
  clientLabel: string;
  internal: boolean;
};

export function partnerFee(o: Opportunity): PartnerFee {
  return {
    feeMinor: o.referral_fee_minor,
    currency: o.referral_fee_currency,
    terms: o.referral_fee_terms,
    version: o.referral_fee_version,
    updatedAt: o.referral_fee_updated_at,
    clientLabel: o.client_label,
    internal: o.internal,
  };
}

/**
 * BR-7 "Referral fee" sort (replaces "earnings"): highest amount first, then currency (A→Z); rows without a fee
 * (own-job matches) last. Amounts in different currencies are not converted.
 */
type FeeSortable = { referral_fee_minor: number | null; referral_fee_currency: string | null };
export function compareReferralFee(a: FeeSortable, b: FeeSortable): number {
  const fa = a.referral_fee_minor;
  const fb = b.referral_fee_minor;
  if (fa === null && fb === null) return 0;
  if (fa === null) return 1;
  if (fb === null) return -1;
  if (fa !== fb) return fb - fa;
  return (a.referral_fee_currency ?? "").localeCompare(b.referral_fee_currency ?? "");
}
