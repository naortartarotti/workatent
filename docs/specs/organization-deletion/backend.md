# Organization deletion — backend (BUILD)

- **Migration:** `supabase/migrations/20261117001400_organization_deletion.sql`
  - `organizations.deleted_at timestamptz`, `deleted_by uuid` (+ `grant select (deleted_at)` to authenticated; `deleted_by` stays private).
  - Guard trigger `organizations_tombstone_guard` (`app.guard_organization_tombstone`): only `app.close_organization` sets them, null → set, never cleared.
  - `app.close_organization(p_org, p_actor)` (internal): the BR-5 wipe + tombstone + `organization.purge_storage` job + audit `organization.deleted`.
  - `public.delete_organization(p_org uuid, p_confirm_slug text) returns void` — errors `not_admin` | `confirm_mismatch` | `open_obligations`.
  - `public.organization_deletion_blockers(p_org uuid) returns jsonb` `{referrals, placements, disputes}` — active members only (`not_found` otherwise).
  - `public.delete_own_account` redefined: orgs where the user is the sole active member are closed via `app.close_organization` (BR-6).
  - BR-4: `deleted_at is null` added to `app.is_member`, `app.has_role`, `app.user_is_member`, `app.user_sees_all`, `public.api_key_authenticate`,
    `public.accept_invitation`, `public.enqueue_due_connector_syncs`; `app.org_settlement_state` → `'closed'`; `app.org_partner_restriction` → `'closed'`;
    `app.assert_pairable` refuses new matches/referrals with a closed org (`organization_closed`).
- **Action** `deleteOrganization(input: { orgSlug: string; confirmSlug: string }): Promise<{ ok: true } | { ok: false; error: 'confirm_mismatch' | 'not_admin' | 'open_obligations' | 'unknown' }>`
  (`src/features/organizations/actions.ts`) — org_admin (`team:manage`), rate limit `org.delete` 5/h.
- **Query** `getOrganizationDeletionBlockers(orgSlug): Promise<{ openObligations: { referrals: number; placements: number; disputes: number } }>`
  (`src/features/organizations/queries.ts`) — any active member.
- **Partner org embeds** now select `(name, deleted_at)`: `src/features/referrals/queries.ts`, `src/features/pipeline/queries.ts`, `src/features/commissions/queries.ts`.
- **Worker:** `organization.purge_storage` → `src/server/queue/handlers/organization-storage.ts` (removes `<org id>/…` in `candidate-documents`, `candidate-photos`, only if `deleted_at` is set).
  Matching (`matching-service.ts`) and connector sync (`connectors/sync.ts`) skip closed orgs.
