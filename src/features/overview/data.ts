import "server-only";
import { getJobsReferralFeeState, type JobReferralFeeState } from "@/features/jobs/queries";
import { can, type RequestContext } from "@/server/auth/context";
import { compareReferralFee, isToReview, listOpportunities, needsDecision, type Opportunity } from "@/features/matching/queries";
import { DECIDABLE } from "@/features/referrals/review";
import type { Database } from "@/server/db/database.types";

type ReferralStatus = Database["public"]["Enums"]["referral_status"];

/** How many rows of one kind the attention queue shows before pointing to the full list. */
const ATTENTION_PER_KIND = 3;

/** Dashboard pipeline chart: live stages in order (the review step groups its three statuses). Labels in `overview.pipeline.stages.<key>`. */
export const PIPELINE_CHART_STAGES = [
  { key: "review", statuses: ["submitted", "under_review", "info_requested"] },
  { key: "accepted", statuses: ["accepted"] },
  { key: "interviewing", statuses: ["interviewing"] },
  { key: "offer", statuses: ["offer"] },
  { key: "hired", statuses: ["hired"] },
] as const;
export type PipelineChartStage = (typeof PIPELINE_CHART_STAGES)[number]["key"];

function stageCounts(rows: { status: string }[]) {
  const counts = PIPELINE_CHART_STAGES.map((s) => ({ key: s.key as PipelineChartStage, count: rows.filter((r) => (s.statuses as readonly string[]).includes(r.status)).length }));
  const live = counts.reduce((n, s) => n + s.count, 0);
  return { stages: counts, closed: rows.length - live };
}

export type BestOpportunity = {
  jobId: string;
  jobTitle: string;
  jobOrg: string;
  clientLabel: string;
  internal: boolean;
  /** Highest-scoring undecided match on this job. */
  top: Opportunity;
  /** Undecided matches on this job, top included. */
  candidateCount: number;
};

/**
 * Everything the Overview renders, read from the same sources the dedicated pages use.
 * Each query stays scoped to the current organization (RLS + explicit org filters).
 */
export async function loadOverview(ctx: RequestContext) {
  const org = ctx.organizationId;
  const canMatch = can(ctx, "referrals:submit");

  const [activeCandidates, allCandidates, openJobs, opportunities, toReview, infoRequested, hireReports, sent, receivedAll] = await Promise.all([
    ctx.db.from("candidates").select("id", { count: "exact", head: true }).eq("organization_id", org).eq("status", "active_for_matching"),
    ctx.db.from("candidates").select("id", { count: "exact", head: true }).eq("organization_id", org).neq("status", "deleted"),
    // "Open" means partner-visible (active, open, permanent, with a referral fee), not just open to referrals.
    can(ctx, "jobs:read") ? getJobsReferralFeeState(ctx).then((rows) => rows.filter((r) => r.partner_visible)) : Promise.resolve([] as JobReferralFeeState[]),
    canMatch ? listOpportunities(ctx) : Promise.resolve([] as Opportunity[]),
    // Received referrals the job owner can decide on now, longest-waiting first.
    ctx.db
      .from("referrals")
      .select("id, job_title_snapshot, candidate_label, submitted_at, source_org:organizations!referrals_source_org_id_fkey(name)", { count: "exact" })
      .eq("target_org_id", org)
      .in("status", [...DECIDABLE] as ReferralStatus[])
      .order("submitted_at", { ascending: true })
      .limit(ATTENTION_PER_KIND),
    // Sent referrals where the hiring recruiter is waiting on an answer from us.
    ctx.db
      .from("referrals")
      .select("id, job_title_snapshot, candidate_label, updated_at", { count: "exact" })
      .eq("source_org_id", org)
      .eq("status", "info_requested")
      .order("updated_at", { ascending: true })
      .limit(ATTENTION_PER_KIND),
    // referral-fee-pivot BR-5: hires reported by the sourcing recruiter that we haven't marked yet.
    ctx.db
      .from("referrals")
      .select("id, job_title_snapshot, candidate_label, hire_reported_at", { count: "exact" })
      .eq("target_org_id", org)
      .not("hire_reported_at", "is", null)
      .neq("status", "hired")
      .order("hire_reported_at", { ascending: false })
      .limit(ATTENTION_PER_KIND),
    ctx.db.from("referrals").select("status").eq("source_org_id", org),
    ctx.db.from("referrals").select("status").eq("target_org_id", org),
  ]);

  // ---- Candidate side: undecided AI matches, grouped by partner job ------------------------
  // Partner jobs only: this card leads to referrals. Own-job matches (internal-matching) stay in the count below.
  const undecided = opportunities.filter((o) => !o.is_internal && needsDecision(o));
  const byJob = new Map<string, BestOpportunity>();
  for (const o of undecided) {
    const j = byJob.get(o.job_id);
    if (!j) {
      byJob.set(o.job_id, { jobId: o.job_id, jobTitle: o.job_title, jobOrg: o.job_org_name, clientLabel: o.client_label, internal: o.internal, top: o, candidateCount: 1 });
    } else {
      j.candidateCount += 1;
      if (o.score > j.top.score || (o.score === j.top.score && compareReferralFee(o, j.top) < 0)) j.top = o;
    }
  }
  const bestOpportunities = [...byJob.values()].sort((a, b) => b.top.score - a.top.score || compareReferralFee(a.top, b.top)).slice(0, 3);
  // Same set as the Matches "To review" tab and the sidebar badge, so the numbers agree.
  const toReviewMatches = opportunities.filter(isToReview);
  const matches = { count: toReviewMatches.length, fresh: toReviewMatches.filter((o) => o.is_new).length, jobs: new Set(toReviewMatches.map((o) => o.job_id)).size };

  const sentRows = sent.data ?? [];

  return {
    canMatch,
    /** @deprecated referral-fee-pivot BR-1: no earnings tile (always false). */
    canMoney: false,
    setup: {
      hasCandidate: (allCandidates.count ?? 0) > 0,
      hasActiveCandidate: (activeCandidates.count ?? 0) > 0,
      hasOpenJob: openJobs.length > 0,
      hasSentReferral: sentRows.length > 0,
    },
    /** @deprecated referral-fee-pivot BR-1: no commission money (always zero). */
    stats: { earned: 0, projected: 0, currency: ctx.currency },
    attention: {
      referrals: (toReview.data ?? []).map((r) => ({
        id: r.id,
        jobTitle: r.job_title_snapshot,
        candidate: r.candidate_label,
        partner: r.source_org?.name ?? null,
        submittedAt: r.submitted_at,
      })),
      referralsTotal: toReview.count ?? 0,
      matches,
      infoRequests: (infoRequested.data ?? []).map((r) => ({ id: r.id, jobTitle: r.job_title_snapshot, candidate: r.candidate_label })),
      infoRequestsTotal: infoRequested.count ?? 0,
      /** @deprecated referral-fee-pivot BR-4: no agreements (always empty). */
      agreements: [] as { id: string; jobTitle: string; candidate: string }[],
      /** @deprecated referral-fee-pivot BR-1: no payouts (always empty). */
      payouts: [] as { id: string; jobTitle: string; candidate: string }[],
      /** BR-5: hires reported by partners on our jobs, not marked hired yet. */
      hireReports: (hireReports.data ?? []).map((r) => ({ id: r.id, jobTitle: r.job_title_snapshot, candidate: r.candidate_label, reportedAt: r.hire_reported_at })),
      hireReportsTotal: hireReports.count ?? 0,
    },
    bestOpportunities,
    // Where every referral stands right now, on each side of the marketplace.
    pipeline: { received: stageCounts(receivedAll.data ?? []), sent: stageCounts(sentRows) },
  };
}

export type OverviewData = Awaited<ReturnType<typeof loadOverview>>;
