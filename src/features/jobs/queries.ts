import { isPastLastPage, searchTerm } from "@/lib/search";
import "server-only";
import { assertCan, type RequestContext } from "@/server/auth/context";
import type { Database } from "@/server/db/database.types";
import type { TermsView } from "./terms-display";

export const JOB_PAGE_SIZE = 25;

export async function listJobs(ctx: RequestContext, opts: { status?: string; q?: string; mine?: boolean; page?: number }) {
  assertCan(ctx, "jobs:read");
  let page = Math.max(1, opts.page ?? 1);
  const run = async () => {
  let query = ctx.db
    .from("jobs")
    .select("id, title, client_name, client_confidential, status, work_arrangement, location_city, location_region, accepts_external_referrals, source, updated_at, owner_id, owner:profiles!jobs_owner_profile_fk(full_name)", {
      count: "exact",
    })
    .eq("organization_id", ctx.organizationId)
    .order("updated_at", { ascending: false })
    .range((page - 1) * JOB_PAGE_SIZE, page * JOB_PAGE_SIZE - 1);
  if (opts.status && opts.status !== "all") query = query.eq("status", opts.status as never);
  if (opts.mine) query = query.eq("owner_id", ctx.userId);
  if (opts.q) {
    const q = searchTerm(opts.q);
    if (q) query = query.or(`title.ilike.%${q}%,client_name.ilike.%${q}%`);
  }
  return query;
  };
  let res = await run();
  // A stale ?page= (rows were archived or filtered away): show the first page instead of an error.
  if (isPastLastPage(res.error) && page > 1) { page = 1; res = await run(); }
  const { data, count, error } = res;
  if (error) throw error;
  return { rows: data ?? [], total: count ?? 0, page };
}

export async function getJob(ctx: RequestContext, id: string) {
  assertCan(ctx, "jobs:read");
  const { data, error } = await ctx.db
    .from("jobs")
    .select("*, owner:profiles!jobs_owner_profile_fk(full_name)")
    .eq("id", id)
    .eq("organization_id", ctx.organizationId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function listJobReferrals(ctx: RequestContext, jobId: string) {
  const { data, error } = await ctx.db
    .from("referrals")
    .select("id, status, candidate_label, submitted_at, updated_at, fit_score, source_org:organizations!referrals_source_org_id_fkey(name, deleted_at)")
    .eq("job_id", jobId)
    .eq("target_org_id", ctx.organizationId)
    .order("submitted_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

/** The organization's country (ISO 3166-1 alpha-2): the default job location on the new-job form. */
export async function getOrgCountry(ctx: RequestContext): Promise<string | null> {
  assertCan(ctx, "jobs:read");
  const { data, error } = await ctx.db.from("organizations").select("country").eq("id", ctx.organizationId).maybeSingle();
  if (error) throw error;
  return data?.country?.trim().toUpperCase() || null;
}

/**
 * referral-fee-pivot BR-2: the org's most recently set referral fee (any of its jobs), to prefill a new job's
 * "Referral fee" block. Null when no job of the org has one. Read-only, RLS-scoped.
 */
export async function getLatestReferralFee(ctx: RequestContext): Promise<{ feeMinor: number; currency: string; terms: string | null } | null> {
  assertCan(ctx, "jobs:read");
  const { data, error } = await ctx.db
    .from("jobs")
    .select("referral_fee_minor, referral_fee_currency, referral_fee_terms")
    .eq("organization_id", ctx.organizationId)
    .not("referral_fee_minor", "is", null)
    .order("referral_fee_updated_at", { ascending: false, nullsFirst: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  if (!data?.referral_fee_minor || !data.referral_fee_currency) return null;
  return { feeMinor: data.referral_fee_minor, currency: data.referral_fee_currency, terms: data.referral_fee_terms };
}

export type JobReferralFeeState = Database["public"]["Functions"]["get_jobs_referral_fee_state"]["Returns"][number];

/**
 * referral-fee-pivot BR-2: owner view of the partner gate, per job: whether partners see it, the owner-only
 * `hidden_reason` when they don't (`not_open` | `no_fee` | `not_permanent` | `no_client_name` | `org_suspended` |
 * `network_hold` | `rules_not_accepted` | `not_active`), the referral fee and how many referrals the hiring side
 * can see. Pass a job id for one job (job page, edit form).
 */
export async function getJobsReferralFeeState(ctx: RequestContext, jobId?: string): Promise<JobReferralFeeState[]> {
  assertCan(ctx, "jobs:read");
  const { data, error } = await ctx.db.rpc("get_jobs_referral_fee_state", { p_org: ctx.organizationId, p_job: jobId });
  if (error) throw error;
  return data ?? [];
}

/** @deprecated referral-fee-pivot: the terms card is gone (its RPC is revoked). Always null; use getLatestReferralFee. */
export async function getLatestJobTerms(ctx: RequestContext): Promise<TermsView | null> {
  assertCan(ctx, "jobs:read");
  return null;
}

/** @deprecated referral-fee-pivot: the terms card is gone. */
export type JobTermsState = Database["public"]["Functions"]["get_jobs_terms_state"]["Returns"][number];

/** @deprecated referral-fee-pivot: get_jobs_terms_state is revoked. Always empty; use getJobsReferralFeeState. */
export async function getJobsTermsState(ctx: RequestContext, jobId?: string): Promise<JobTermsState[]> {
  assertCan(ctx, "jobs:read");
  void jobId;
  return [];
}
