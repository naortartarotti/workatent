import "server-only";
import type { RequestContext } from "@/server/auth/context";
import type { UserClient } from "@/server/supabase/server";
import { REVIEWS_PAGE_SIZE, type RatingDirection, type RatingTag } from "./schemas";

export type OwnRating = {
  id: string;
  stars: number;
  tags: RatingTag[];
  comment: string | null;
  comment_hidden: boolean;
  created_at: string;
  updated_at: string;
  /** Hired referrals only: end of the BR-4 edit window. */
  editable_until: string | null;
  editable: boolean;
};

/** BR-5: the counterpart's rating, or only the fact that it exists and when it will be revealed. */
export type CounterpartRating =
  | { state: "hidden"; reveal_at: string }
  | {
      state: "visible";
      stars: number;
      tags: RatingTag[];
      /** Null when there is no comment or an admin hid it. */
      comment: string | null;
      comment_hidden: boolean;
      created_at: string;
      updated_at: string;
    };

export type ReferralRatings = {
  referral_id: string;
  side: "source" | "target";
  direction: RatingDirection;
  ratee_org_id: string;
  /** BR-2: final status and it passed through `accepted`. */
  rateable: boolean;
  /** Rateable and this org has not rated yet (editing an existing rating: see `own.editable`). */
  can_rate: boolean;
  own: OwnRating | null;
  /** Null when the counterpart has not rated. */
  counterpart: CounterpartRating | null;
};

export type OrgReputation = {
  org_id: string;
  rating_count: number;
  /** Null under 3 revealed ratings (BR-6: show "New to the network"). */
  avg_stars: number | null;
  tag_counts: Partial<Record<RatingTag, number>>;
  paid_rated_count: number;
  /** 0..1, null when no rating carries a payment tag. */
  paid_as_agreed_rate: number | null;
  /** BR-8 signals: referrals received from partners in the last 12 months. */
  received_referrals: number;
  answered_rate: number | null;
  median_first_response_business_days: number | null;
  hires_count: number;
  hires_as_hiring: number;
  hires_as_sourcing: number;
};

export type OrgReputationSummary = {
  org_id: string;
  rating_count: number;
  avg_stars: number | null;
  paid_as_agreed_rate: number | null;
  hires_count: number;
};

export type OrgReview = {
  stars: number;
  tags: RatingTag[];
  comment: string;
  direction: RatingDirection;
  created_at: string;
};

const notFound = (e: { message?: string } | null) => !!e?.message && /not_found/.test(e.message);

/** Ratings of a referral as seen by the caller's org. Null when the referral is not visible to the caller. */
export async function getReferralRatings(ctx: RequestContext, referralId: string): Promise<ReferralRatings | null> {
  const { data, error } = await ctx.db.rpc("get_referral_ratings", { p_org: ctx.organizationId, p_referral: referralId });
  if (notFound(error)) return null;
  if (error) throw error;
  return data as unknown as ReferralRatings;
}

export async function fetchOrgReputation(db: UserClient, viewerOrgId: string, orgId: string): Promise<OrgReputation | null> {
  const { data, error } = await db.rpc("get_org_reputation", { p_viewer_org: viewerOrgId, p_org: orgId });
  if (notFound(error)) return null;
  if (error) throw error;
  return data as unknown as OrgReputation;
}

/** BR-6/BR-8 full reputation of an org (the panel). Null when the org is not visible to the caller. */
export async function getOrgReputation(ctx: RequestContext, orgId: string): Promise<OrgReputation | null> {
  return fetchOrgReputation(ctx.db, ctx.organizationId, orgId);
}

/** Compact reputation for many orgs at once (match cards, received referrals). Keyed by org id; max 100 ids. */
export async function getOrgReputationSummaries(ctx: RequestContext, orgIds: string[]): Promise<Map<string, OrgReputationSummary>> {
  const ids = [...new Set(orgIds)].slice(0, 100);
  const out = new Map<string, OrgReputationSummary>();
  if (ids.length === 0) return out;
  const { data, error } = await ctx.db.rpc("get_org_reputation_summaries", { p_viewer_org: ctx.organizationId, p_orgs: ids });
  if (error) throw error;
  for (const row of data ?? []) {
    out.set(row.org_id, {
      org_id: row.org_id,
      rating_count: row.rating_count ?? 0,
      avg_stars: row.avg_stars ?? null,
      paid_as_agreed_rate: row.paid_as_agreed_rate ?? null,
      hires_count: row.hires_count ?? 0,
    });
  }
  return out;
}

export async function fetchOrgReviews(db: UserClient, viewerOrgId: string, orgId: string, page = 1) {
  const p = Math.max(1, page);
  const { data, error } = await db.rpc("list_org_reviews", {
    p_viewer_org: viewerOrgId,
    p_org: orgId,
    p_limit: REVIEWS_PAGE_SIZE,
    p_offset: (p - 1) * REVIEWS_PAGE_SIZE,
  });
  if (notFound(error)) return null;
  if (error) throw error;
  const rows = data ?? [];
  const reviews: OrgReview[] = rows.map((r) => ({
    stars: r.stars,
    tags: (r.tags ?? []) as RatingTag[],
    comment: r.comment,
    direction: r.direction as RatingDirection,
    created_at: r.created_at,
  }));
  return { reviews, total: Number(rows[0]?.total_count ?? 0), page: p, pageSize: REVIEWS_PAGE_SIZE };
}

/** BR-7: revealed, non-hidden comments received by an org, newest first. No rater identity. */
export async function listOrgReviews(ctx: RequestContext, orgId: string, page = 1) {
  return fetchOrgReviews(ctx.db, ctx.organizationId, orgId, page);
}

export type AdminRatingComment = {
  id: string;
  referral_id: string;
  rater_org_id: string;
  rater_org_name: string;
  ratee_org_id: string;
  ratee_org_name: string;
  direction: RatingDirection;
  stars: number;
  tags: RatingTag[];
  comment: string;
  created_at: string;
  comment_hidden_at: string | null;
  comment_hidden_reason: string | null;
};

/** Platform admin moderation queue (BR-9). `db` must be the admin's own user client; the RPC re-checks is_platform_admin. */
export async function listRatingCommentsForAdmin(db: UserClient, opts: { onlyVisible?: boolean; page?: number } = {}) {
  const pageSize = 50;
  const page = Math.max(1, opts.page ?? 1);
  const { data, error } = await db.rpc("admin_list_rating_comments", {
    p_only_visible: opts.onlyVisible ?? true,
    p_limit: pageSize,
    p_offset: (page - 1) * pageSize,
  });
  if (error) throw error;
  const rows = data ?? [];
  const items: AdminRatingComment[] = rows.map((r) => ({
    id: r.id,
    referral_id: r.referral_id,
    rater_org_id: r.rater_org_id,
    rater_org_name: r.rater_org_name,
    ratee_org_id: r.ratee_org_id,
    ratee_org_name: r.ratee_org_name,
    stars: r.stars,
    comment: r.comment,
    created_at: r.created_at,
    direction: r.direction as RatingDirection,
    tags: (r.tags ?? []) as RatingTag[],
    comment_hidden_at: r.comment_hidden_at ?? null,
    comment_hidden_reason: r.comment_hidden_reason ?? null,
  }));
  return { items, total: Number(rows[0]?.total_count ?? 0), page, pageSize };
}
