# internal-matching — backend

Migration: `supabase/migrations/20261215001000_internal_matching.sql`

- Drops `matches_check` (candidate_org_id <> job_org_id). Internal match = `candidate_org_id = job_org_id`.
- `app.on_job_change`: inactive → expire all; not accepting external → expire only external; active → enqueue `match.job`.
- `app.assert_pairable`: demo boundary skipped for same-org pairs (closed/suspended still refused on insert).
- `app.assert_own_match` / `mark_matches_seen`: internal matches on own active jobs allowed (even if partner-restricted).
- `get_job_match_summary`: excludes internal matches (partner count unchanged).
- `get_opportunities(p_org, p_candidate?, p_match?, p_scope 'all'|'partners'|'mine' = 'all')` + `is_internal boolean`.
  Internal rows: full job info (location/description/salary unmasked, real client name), all terms/rule/fee/share
  fields null, `referral_id` null, `internal` false. Partner restriction hides partner rows only.
- New `get_job_internal_matches(p_job)` → `match_id, candidate_id, candidate_name, candidate_headline, band, score,
  refreshed_at` (job-org member; active job only; strong/potential; recruiter record scope; max 100).

Worker (`matching-service.ts`): candidate recompute = external pass (other orgs, active, open to partners) + internal
pass (own org, active). Job recompute = internal pass always, external pass only when open to partners.

Queries (`src/features/matching/queries.ts`):
- `MATCH_SCOPES`, `type MatchScope`, `parseMatchScope(v: unknown): MatchScope`
- `listOpportunities(ctx, { candidateId?, matchId?, scope?: MatchScope })` — `referrals:submit`; rows have `is_internal`
- `listJobInternalMatches(ctx, jobId): Promise<InternalJobMatch[]>` — `jobs:read` (+ `candidates:read`, else `[]`)
- `submitReferral` resolves the match with scope `partners` and refuses internal matches (BR-5).
