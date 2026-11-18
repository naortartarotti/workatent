# Self-service account deletion — brief (BUILD)

**Goal:** a signed-in user can delete their own Workatent account from their profile page. Personal data is
anonymized, access ends, the login is gone, and the original email can be used for a new sign-up. Immutable
evidence (consents, referral history, messages, terms, hire/ledger, audit) is kept, pointing to an anonymous
tombstone. Québec Law 25 / PIPEDA right to request deletion ⚖️ (retention periods to be confirmed by counsel).

## Why a tombstone, not a hard delete
79 FKs point at `auth.users` / `profiles`, many NOT NULL / NO ACTION and several in immutable tables
(`referral_messages.author_id`, `candidate_consents.recorded_by`, `job_terms_versions.created_by`, …).
So the `auth.users` and `profiles` rows stay (same id) and are stripped of personal data.

## Business rules
- **BR-1 Anonymize profile:** `full_name = ''`, `email = 'deleted-<id>@deleted.invalid'`, `headline = null`,
  `specialties = '{}'`, `regions = '{}'`; new column `profiles.deleted_at timestamptz`.
- **BR-2 Kill the login:** in `auth.users` set email to the same placeholder, `phone = null`,
  `raw_user_meta_data = '{}'`, `encrypted_password = ''`, `banned_until = 'infinity'`; delete the user's rows in
  `auth.identities`, `auth.sessions`, `auth.refresh_tokens`, `auth.mfa_factors`, `auth.one_time_tokens`.
  The original email is free again → a new sign-up with it works.
- **BR-3 End access:** remove the user's org memberships (delete if nothing references `organization_memberships.id`,
  otherwise set `status = 'suspended'`). Delete `notifications`, `notification_preferences`, `app.rate_limits`.
  Revoke (`revoked_at`-style) `api_keys` they created. Delete `connections` they own (personal OAuth tokens) if not
  referenced by immutable rows; otherwise disable and wipe tokens.
- **BR-4 Last admin with teammates → blocked** (`last_admin`): if the user is the last active `org_admin` of an org
  that still has other active members, they must promote someone first.
- **BR-5 Sole member with open obligations → blocked** (`open_obligations`): if the user is the only active member of
  an org that has open referrals/placements (incl. in guarantee) or open disputes with other orgs — same test as
  settlement mode in `20261116001400_settlement_mode.sql`. With none, deletion proceeds and the org is left memberless
  (data retained, unreachable).
- **BR-6 Ownership hand-over:** in orgs that keep members, `candidates.owner_id` / `jobs.owner_id` owned by the user move
  to the longest-standing remaining active `org_admin`.
- **BR-7** Platform admins cannot self-delete (`platform_admin`).
- **BR-8** Confirmation: the user types their current email exactly (`confirm_mismatch`). One audit event
  `account.deleted` (actor = the user id, no PII in payload). All of it in one transaction, in one
  SECURITY DEFINER RPC `public.delete_own_account()`; it bypasses immutable triggers only by not touching immutable
  tables (no trigger disabling).
- **BR-9** Afterwards the session is signed out and the user lands on `/` with a confirmation message.
- **BR-10** Anywhere a profile name renders, an empty name of a deleted profile shows "Deleted user" (i18n), never the
  placeholder email.

## Contract (backend ↔ frontend)
- Server Action `deleteOwnAccount(input: { confirmEmail: string })` in `src/features/profile/actions.ts`, inside
  `guard()`, Zod-validated. Returns `{ ok: true }` or `{ ok: false, error: 'confirm_mismatch' | 'last_admin' |
  'open_obligations' | 'platform_admin' | 'unknown' }`. On success it signs out server-side; the client then goes to
  `/?account=deleted`.
- Read helper for the UI (same file or queries): `getAccountDeletionBlockers()` →
  `{ lastAdminOf: {slug,name}[], openObligationsIn: {slug,name}[], platformAdmin: boolean }` so the page can explain
  blockers before the user tries.

## Acceptance criteria
1. Profile page (`/workspace/[orgSlug]/profile`) has a "Delete account" danger zone at the bottom.
2. With blockers, the zone lists them (which org, what to do) and the delete button is disabled.
3. Without blockers, the button opens a dialog explaining what is deleted and what is kept; it requires typing the
   current email; the confirm button stays disabled until it matches.
4. Confirming deletes the account, signs out, and shows a confirmation on the landing page.
5. Signing in with the old email/password fails; signing up again with the same email works.
6. Teammates still see the referral history/messages; the author shows as "Deleted user".
7. Candidates/jobs owned by the user now belong to the remaining admin.
8. en/fr/pt strings for everything.

## Out of scope
Grace period / undo, export-my-data, emailing a confirmation, deleting a whole organization, admin-initiated deletion.
