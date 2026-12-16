# Partner ratings (pivot phase 3)

Status: in progress (BUILD) · Slug: `partner-ratings` · Source: `docs/product/pivot-assinatura.md` §Fase 3

## Business rules
- **BR-1** The pipeline's last column is renamed **Closed**. It groups `hired` and the closed statuses (`rejected`, `cancelled`, `withdrawn`).
- **BR-2** A referral becomes *rateable* when it is in one of those final statuses AND it was accepted at some point (it passed through `accepted`; use the status history/events). Referrals declined before acceptance are not rateable.
- **BR-3** Each side rates the other organization once per referral:
  - the source org rates the job org;
  - the job org rates the source org.

  The rating has:
  - `stars` 1–5, required;
  - optional tags from a fixed list per direction;
  - an optional comment of ≤ 500 chars.

  Tags when rating the **hiring side**:
  - `responsive`
  - `clear_feedback`
  - `paid_as_agreed`
  - `paid_late`
  - `not_paid`

  Tags when rating the **sourcing side**:
  - `qualified_candidate`
  - `candidate_well_briefed`
  - `good_communication`
  - `candidate_dropped`
- **BR-4** Editing:
  - Ratings on `hired` referrals stay editable for 120 days after first submission, so payment can be reflected.
  - Other ratings are final once submitted.
- **BR-5** Simultaneous reveal:
  - A rating is visible to the counterpart only when both sides have rated, or 14 days after the first rating.
  - Until then the counterpart sees "Rated, hidden until you rate or {date}".
- **BR-6** Org reputation:
  - average stars and count of *revealed* ratings received;
  - tag frequencies;
  - "paid as agreed" rate = paid_as_agreed / (paid_as_agreed + paid_late + not_paid).

  The average is shown only with ≥ 3 revealed ratings; otherwise "New to the network". There is no public ranking.
- **BR-7** Reputation is shown:
  - on partner match cards and the submit screen (job org's reputation);
  - on received referrals (source org's reputation);
  - on an org reputation panel reachable from those, with the list of revealed comments (comment text, stars, date, no author name, just "a partner").
- **BR-8** Automatic signals next to the stars, computed from data:
  - median first-response time to received referrals (business days, existing helpers if any);
  - % of received referrals answered;
  - number of hires.
- **BR-9** Admin can hide a comment (with a reason) after review. Admin can't change stars.
- **BR-10** New table(s) with RLS:
  - Raters write only through an RPC that checks membership, rateability and direction.
  - Reads go through RPCs that apply the reveal rule.
  - In-app notification "Rate your partner" when a referral becomes rateable, to both sides.

## Acceptance criteria
- **AC-1** A hired referral that had been accepted shows "Rate this partner" to both sides. A declined-at-review one doesn't.
- **AC-2** Before both sides rate, neither sees the other's stars. After both rate, both are visible.
- **AC-3** The average appears on the partner card only from 3 revealed ratings.
- **AC-4** The source org can edit a rating on a hired referral within 120 days, and not after.
- **AC-5** Admin can hide a comment. The stars still count.
- **AC-6** Lint and typecheck pass. The DB types are regenerated. The new RPCs are added to the api-surface allow-list.
