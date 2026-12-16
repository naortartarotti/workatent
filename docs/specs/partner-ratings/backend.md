# partner-ratings: backend

Migration: `supabase/migrations/20261215005000_partner_ratings.sql`

## Data
- `public.partner_ratings`: one row per (referral, rater org). Holds stars (1–5), tags (per-direction list checked in the DB, at most one payment tag), comment (≤ 500), `editable_until` and the admin hide fields.
- RLS is on with no policies, and `authenticated` has no grants. All access goes through the RPCs.
- Rateable (BR-2) = `app.referral_rateable`: the status is hired/rejected/cancelled/withdrawn, a `referral_status_events` row with `to_status = 'accepted'` exists, and the two orgs differ.
- Reveal (BR-5) = `app.rating_reveal_at`: if both sides rated, the time of the second rating. Otherwise the first rating + 14 days.
- Edit (BR-4): only while the referral is `hired` and `now() < editable_until`, which is first submission + 120 days. If a referral becomes hired after it was rated, the trigger opens the window. Every other rating is final.
- Trigger `referrals_rateable_notify` (AFTER UPDATE OF status) sends `rating.requested` ("Rate your partner") to both orgs on the first move into a final status. The link is `/referrals/{id}`, so it is record-scoped.
- `rate_partner` also notifies the counterpart with `rating.received` (hidden until they rate) or `rating.revealed` (both rated).

## RPCs (public, authenticated)
- `rate_partner(p_org, p_referral, p_stars, p_tags, p_comment)` → `{id, created}`. Errors: `forbidden`, `not_found`, `not_rateable`, `rating_final`, `invalid_rating`, `invalid_rating_tags`.
- `get_referral_ratings(p_org, p_referral)` → `{referral_id, side, direction, ratee_org_id, rateable, can_rate, own|null, counterpart|null}`. `counterpart` is either `{state:'hidden', reveal_at}` or `{state:'visible', stars, tags, comment, ...}`.
- `get_org_reputation(p_viewer_org, p_org)` → jsonb with these fields: `rating_count`, `avg_stars` (null when < 3), `tag_counts`, `paid_as_agreed_rate`, `paid_rated_count`, `received_referrals`, `answered_rate`, `median_first_response_business_days`, `hires_count`, `hires_as_hiring`, `hires_as_sourcing`.
- `get_org_reputation_summaries(p_viewer_org, p_orgs uuid[] ≤ 100)` → rows with `org_id`, `rating_count`, `avg_stars`, `paid_as_agreed_rate`, `hires_count`. Used for cards.
- `list_org_reviews(p_viewer_org, p_org, p_limit ≤ 50, p_offset)` → `stars`, `tags`, `comment`, `direction`, `created_at`, `total_count`. Only revealed comments that are not hidden, with no rater identity.
- `admin_list_rating_comments(p_only_visible, p_limit ≤ 100, p_offset)`: platform admin only.
- `admin_hide_rating_comment(p_rating, p_reason 3–500)`: platform admin only. Stars are untouched. Writes an audit event.

Reputation viewer rule: the caller must be an active member of `p_viewer_org`. The target org must not be closed and must be on the same side of the demo boundary.

## Server (src/features/ratings)
- `schemas.ts` (client-safe): tag lists, `tagsFor(direction)`, `ratePartnerSchema` and related constants.
- `queries.ts`: `getReferralRatings(ctx, referralId)`, `getOrgReputation(ctx, orgId)`, `getOrgReputationSummaries(ctx, orgIds)`, `listOrgReviews(ctx, orgId, page)`, `listRatingCommentsForAdmin(db, opts)`.
- `actions.ts`: `ratePartner(orgSlug, input)`, `loadOrgReputation(orgSlug, {orgId})`, `loadOrgReviews(orgSlug, {orgId, page})`, `hideRatingComment({ratingId, reason})`.
- Error copy keys go under `ratings.errors.<code>` and messages under `ratings.messages.{saved,updated,commentHidden}`. Frontend adds them.

## Choices
- Every RPC takes the acting org (`p_org` / `p_viewer_org`) from `getRequestContext` instead of guessing it from the user. This is safe when a user belongs to more than one org.
- BR-8 response metrics cover referrals received in the last 12 months. A referral the source withdrew before any answer is left out of the denominator. A "response" is any target-side status event.
- Editing a comment clears an earlier admin hide, because the new text has not been moderated yet.
