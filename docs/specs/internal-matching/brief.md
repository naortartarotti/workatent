# Internal matching + scope filter (pivot phase 2)

Status: in progress (BUILD) · Slug: `internal-matching` · Source: `docs/product/pivot-assinatura.md` §Fase 2

## Goal
An agency's candidates are also matched against the agency's OWN active jobs (not only partners' open jobs), and the Matches screen filters by scope.

## Business rules
- **BR-1** Matching pairs an org's active candidates with (a) other orgs' partner-visible jobs, as today, and (b) the same org's jobs with status `active`, whether or not they accept external referrals.
- **BR-2** A match is *internal* when candidate org = job org. Internal matches are visible only to that org. Nothing about them leaks to other orgs (counts, RPCs, notifications).
- **BR-3** Job trigger: when a job stops being `active`, expire all its matches. When it stops accepting external referrals, expire only its external matches. An active job keeps or recomputes its internal matches.
- **BR-4** Demo/real org pairing guards (`app.guard_match_pair`) still apply to external pairs; internal pairs are always allowed.
- **BR-5** Internal matches never create a referral (`referrals.source_org_id <> target_org_id` stays). Their primary action is "Save to shortlist" (existing triage `saved`). The internal pipeline/shortlist with stages ships in a later step and is out of scope here.
- **BR-6** The Matches screen (today `/workspace/[orgSlug]/opportunities`) gets a scope filter `?scope=all|partners|mine` (default `all`), kept in the URL and combinable with the existing views, sorts and grouping. An internal match card shows the full job (own job, no anonymization, no fee/share) and an "Internal · your job" badge. "Not eligible" and saved/dismissed views work per scope.
- **BR-7** The own job's page lists the internal matching candidates (name, band, score, link) next to the existing anonymized partner-match count.
- **BR-8** Rename the nav label "Opportunities" to "Matches" (en/fr/pt). The route stays `/opportunities`.

## Acceptance criteria
- **AC-1** An org with 1 active candidate and 1 active own job (closed to partners) with fitting skills gets an internal match within one worker cycle.
- **AC-2** That match appears under scope `mine` and `all`, and never under `partners`. It never appears to any other org.
- **AC-3** Pausing or closing the own job expires the internal match.
- **AC-4** External matching behaves exactly as before.
- **AC-5** The own job page shows the internal candidates list. The partner count is unchanged.
- **AC-6** Lint and typecheck pass. The DB types are regenerated.

## Out of scope
Internal pipeline stages, referral fee changes (phase 1), ratings, subscription.
