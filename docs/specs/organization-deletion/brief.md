# Organization deletion — brief (BUILD)

**Goal:** an org admin can delete (close) their organization from the org settings page. Everyone loses access, the
org's operational data is wiped where nothing immutable depends on it, and the org disappears from the network.
Evidence shared with other agencies (referrals, messages, consents, terms, hire/ledger, audit) is kept: partners still
see the history, with the org shown as closed. Same reasoning as `docs/specs/self-account-deletion/brief.md`: many
NOT NULL / immutable FKs point at `organizations.id`, so the org row stays as a **tombstone**. Law 25 / PIPEDA ⚖️:
retention of the kept evidence to be confirmed by counsel.

## Business rules
- **BR-1 Who:** only an active `org_admin` of the org (`not_admin`). Platform admins have no special path here.
- **BR-2 Confirm:** the admin types the organization's slug exactly (`confirm_mismatch`).
- **BR-3 Blocked with open obligations** (`open_obligations`): same test as account deletion / settlement mode,
  `app.org_has_open_obligations(org)` (open referrals, placements incl. guarantee, open disputes). The UI lists them.
- **BR-4 Tombstone:** new columns `organizations.deleted_at timestamptz`, `deleted_by uuid`. Name and slug are kept
  (business identity, not personal data; slug stays reserved). Closed orgs are excluded everywhere orgs are discovered
  or matched (directory, opportunities/matching, invitations, connector syncs, worker jobs) and their workspace routes
  404 — check every place that lists or joins orgs from another org's point of view and filter `deleted_at is null`.
- **BR-5 Wipe, in one SECURITY DEFINER transaction `public.delete_organization(p_org uuid, p_confirm_slug text)`:**
  - delete all memberships (all users lose access; their accounts stay and can create/join another org);
  - delete pending invitations; delete connections (Vault secrets via existing trigger); revoke API keys;
  - delete org notifications;
  - candidates not referenced by any immutable row or referral → hard delete (with their documents/files);
    candidates that are referenced → anonymize the mutable personal fields (name, email, phone, links, resume text,
    photo, documents) — the immutable shared-profile snapshots stay as they are;
  - jobs not referenced → delete; referenced → set to closed/unpublished;
  - never disable triggers; never touch immutable tables; use `app.rules_gate_exempt` like `delete_own_account`.
  - one audit event `organization.deleted` (organization = the org, actor = caller, no PII).
- **BR-6 Account deletion integration:** in `delete_own_account`, when the user is the sole active member of an org
  without open obligations, that org is closed with the same internal routine (instead of being left memberless).
  Factor the wipe into `app.close_organization(p_org uuid, p_actor uuid)` used by both.
- **BR-7** Partners' views (referral detail/list, history) show the org name with a "Closed" marker.

## Contract (backend ↔ frontend)
- Server Action `deleteOrganization(input: { orgSlug: string; confirmSlug: string })` in
  `src/features/organizations/actions.ts`, inside `guard()`, Zod; tenant from `getRequestContext(orgSlug)`, never an id
  from the client. Returns `{ ok: true }` or `{ ok: false, error: 'confirm_mismatch' | 'not_admin' | 'open_obligations' | 'unknown' }`.
  Client then navigates to `/workspace` (full reload) — that route must handle a user with zero orgs (onboarding / create org).
- Query `getOrganizationDeletionBlockers(orgSlug)` in `src/features/organizations/queries.ts` →
  `{ openObligations: { referrals: number; placements: number; disputes: number } }` (counts are enough).
- Read RPC for the blockers, e.g. `public.organization_deletion_blockers(p_org uuid)` returning jsonb, members only.
- Organization rows exposed to the UI get `deleted_at` so partner views can show "Closed".

## Acceptance criteria
1. `/workspace/[orgSlug]/settings` has a "Delete organization" danger zone at the bottom, visible only to org admins.
2. With open obligations, it shows the counts and what to do; the button is disabled.
3. Otherwise a dialog explains what is deleted vs kept, requires typing the slug; confirm disabled until it matches.
4. Confirming closes the org, removes every member's access, and lands the admin on `/workspace` (create/join flow).
5. Former members no longer see the org; `/workspace/<slug>` 404s for them.
6. The org no longer appears in directory/matching for other orgs.
7. A partner org's referral history with it still opens, showing the org as "Closed".
8. A sole member deleting their account (no obligations) also closes the org.
9. en/fr/pt strings.

## Out of scope
Undo/grace period, data export, transferring the org to another user, freeing the slug.
