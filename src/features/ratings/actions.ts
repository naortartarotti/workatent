"use server";

import { revalidatePath } from "next/cache";
import { assertCan, can, getRequestContext, getSessionUser } from "@/server/auth/context";
import { AuthorizationError } from "@/server/auth/errors";
import { guard, parse, rateLimit } from "@/server/actions/guard";
import { createClient } from "@/server/supabase/server";
import { toActionError, type ActionResult } from "@/lib/actions/result";
import { I18N_PREFIX, msg } from "@/i18n/translate";
import { hideCommentSchema, orgReputationSchema, orgReviewsSchema, orgSlugSchema, ratePartnerSchema, type RatePartnerInput } from "./schemas";
import { fetchOrgReputation, fetchOrgReviews, type OrgReputation, type OrgReview } from "./queries";

/** Rating error codes raised by the RPCs → `ratings.errors.<code>` (copy added by Frontend). Others go through toActionError. */
const RATING_CODES = ["not_rateable", "rating_final", "invalid_rating_tags", "invalid_rating"] as const;
function ratingError(error: { message?: string } | null): ActionResult<never> {
  const raw = error?.message ?? "";
  const code = RATING_CODES.find((c) => raw === c || raw.startsWith(c));
  if (code) return { ok: false, error: `${I18N_PREFIX}ratings.errors.${code}`, code };
  return toActionError(error);
}

/** BR-3/BR-4: create this org's rating of the counterpart, or edit it while the hired-referral window is open. */
export async function ratePartner(orgSlug: string, input: RatePartnerInput): Promise<ActionResult<{ id: string; created: boolean }>> {
  return guard(async () => {
    const ctx = await getRequestContext(parse(orgSlugSchema, orgSlug));
    if (!can(ctx, "referrals:submit") && !can(ctx, "referrals:review")) throw new AuthorizationError();
    const v = parse(ratePartnerSchema, input);
    await rateLimit(ctx.db, "rating.submit", 30, 3600);
    const { data, error } = await ctx.db.rpc("rate_partner", {
      p_org: ctx.organizationId,
      p_referral: v.referralId,
      p_stars: v.stars,
      p_tags: v.tags,
      p_comment: v.comment ?? "",
    });
    if (error) return ratingError(error);
    revalidatePath(`/workspace/${ctx.organizationSlug}/referrals/${v.referralId}`);
    const res = data as unknown as { id: string; created: boolean };
    return { ok: true, data: res, message: `${I18N_PREFIX}ratings.messages.${res.created ? "saved" : "updated"}` };
  });
}

/** Reputation panel opened from a card (client-side). Same rules as getOrgReputation. */
export async function loadOrgReputation(orgSlug: string, input: { orgId: string }): Promise<ActionResult<OrgReputation>> {
  return guard(async () => {
    const ctx = await getRequestContext(parse(orgSlugSchema, orgSlug));
    assertCan(ctx, "jobs:read");
    const v = parse(orgReputationSchema, input);
    const rep = await fetchOrgReputation(ctx.db, ctx.organizationId, v.orgId);
    if (!rep) return { ok: false, error: msg("errors.not_found") };
    return { ok: true, data: rep };
  });
}

export async function loadOrgReviews(orgSlug: string, input: { orgId: string; page?: number }): Promise<ActionResult<{ reviews: OrgReview[]; total: number; page: number; pageSize: number }>> {
  return guard(async () => {
    const ctx = await getRequestContext(parse(orgSlugSchema, orgSlug));
    assertCan(ctx, "jobs:read");
    const v = parse(orgReviewsSchema, input);
    const res = await fetchOrgReviews(ctx.db, ctx.organizationId, v.orgId, v.page);
    if (!res) return { ok: false, error: msg("errors.not_found") };
    return { ok: true, data: res };
  });
}

/** BR-9: platform admin hides a comment (stars still count). The RPC re-checks is_platform_admin. */
export async function hideRatingComment(input: { ratingId: string; reason: string }): Promise<ActionResult> {
  return guard(async () => {
    const user = await getSessionUser();
    if (!user?.isPlatformAdmin) throw new AuthorizationError();
    const v = parse(hideCommentSchema, input);
    const db = await createClient();
    await rateLimit(db, "admin.rating.hide", 60, 3600);
    const { error } = await db.rpc("admin_hide_rating_comment", { p_rating: v.ratingId, p_reason: v.reason });
    if (error) return toActionError(error);
    revalidatePath("/admin", "layout");
    return { ok: true, message: `${I18N_PREFIX}ratings.messages.commentHidden` };
  });
}
