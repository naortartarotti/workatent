import { isPastLastPage } from "@/lib/search";
import "server-only";
import { assertCan, type RequestContext } from "@/server/auth/context";
import type { Database } from "@/server/db/database.types";
import { termsFromRow, type TermsView } from "./terms-display";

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
    const q = opts.q.replace(/[%,()]/g, " ").trim().slice(0, 80);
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
    .select("id, status, candidate_label, submitted_at, updated_at")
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
 * The org's most recently published job terms version (any of its jobs), used to prefill the
 * new-job terms card. Null when the org never opened a job to partners. Read-only, RLS-scoped.
 */
export async function getLatestJobTerms(ctx: RequestContext): Promise<TermsView | null> {
  assertCan(ctx, "jobs:read");
  const { data, error } = await ctx.db
    .from("job_terms_versions")
    .select("version_no, created_at, kind, fee_basis, rate_bps, flat_fee_minor, min_fee_minor, currency, search_type, guarantee_days, guarantee_remedy, payment_terms_days, ownership_months")
    .eq("organization_id", ctx.organizationId)
    .eq("kind", "job")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data ? termsFromRow(data) : null;
}

export type JobTermsState =Database["public"]["Functions"]["get_jobs_terms_state"]["Returns"][number];

/**
 * N2 owner view of the partner gate (BR-3, BR-7, BR-33): per job, whether partners see it, the owner-only
 * reason when they don't, the current terms version and how many referrals the hiring side can see.
 * Pass a job id for one job (job page, edit form prefill).
 */
export async function getJobsTermsState(ctx: RequestContext, jobId?: string): Promise<JobTermsState[]> {
  assertCan(ctx, "jobs:read");
  const { data, error } = await ctx.db.rpc("get_jobs_terms_state", { p_org: ctx.organizationId, p_job: jobId });
  if (error) throw error;
  return data ?? [];
}
