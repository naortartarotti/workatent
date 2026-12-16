import { z } from "zod";
import { msg } from "@/i18n/translate";

/** Client-safe module (no server-only imports): the rating form can use the tag lists. */
const id = z.uuid(msg("errors.invalidId"));

/** BR-3: fixed tag lists per direction. Keep in sync with supabase/migrations/20261215005000_partner_ratings.sql. */
export const HIRING_SIDE_TAGS = ["responsive", "clear_feedback", "paid_as_agreed", "paid_late", "not_paid"] as const;
export const SOURCING_SIDE_TAGS = ["qualified_candidate", "candidate_well_briefed", "good_communication", "candidate_dropped"] as const;
export const PAYMENT_TAGS = ["paid_as_agreed", "paid_late", "not_paid"] as const;
export const RATING_TAGS = [...HIRING_SIDE_TAGS, ...SOURCING_SIDE_TAGS] as const;

export type HiringSideTag = (typeof HIRING_SIDE_TAGS)[number];
export type SourcingSideTag = (typeof SOURCING_SIDE_TAGS)[number];
export type RatingTag = (typeof RATING_TAGS)[number];
/** to_hiring: the sourcing org rates the job org. to_sourcing: the job org rates the sourcing org. */
export type RatingDirection = "to_hiring" | "to_sourcing";

export const RATING_COMMENT_MAX = 500;
export const MIN_RATINGS_FOR_AVERAGE = 3;
export const REVIEWS_PAGE_SIZE = 20;

export function tagsFor(direction: RatingDirection): readonly RatingTag[] {
  return direction === "to_hiring" ? HIRING_SIDE_TAGS : SOURCING_SIDE_TAGS;
}

export const orgSlugSchema = z.string().trim().min(1).max(100);

/** The direction is decided by the database from the caller's side; it only checks tags are from the full list here. */
export const ratePartnerSchema = z.object({
  referralId: id,
  stars: z.coerce.number().int().min(1).max(5),
  tags: z.array(z.enum(RATING_TAGS)).max(RATING_TAGS.length).default([])
    .refine((t) => t.filter((x) => (PAYMENT_TAGS as readonly string[]).includes(x)).length <= 1, { message: "One payment tag at most" }),
  comment: z.string().trim().max(RATING_COMMENT_MAX).optional().nullable(),
});
export type RatePartnerInput = z.input<typeof ratePartnerSchema>;

export const orgReputationSchema = z.object({ orgId: id });
export const orgReviewsSchema = z.object({ orgId: id, page: z.coerce.number().int().min(1).max(1000).default(1) });

export const hideCommentSchema = z.object({ ratingId: id, reason: z.string().trim().min(3).max(500) });
