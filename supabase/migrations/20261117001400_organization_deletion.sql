-- Organization deletion (docs/specs/organization-deletion/brief.md, BR-1..BR-7).
--
-- Tombstone, not a hard delete: ~55 FKs point at organizations.id, most NOT NULL / NO ACTION, several from
-- immutable tables (hire_records, job_terms_versions, commission_ledger_entries, audit_events, ...). The
-- organizations row stays (name + slug: business identity, slug stays reserved) with deleted_at / deleted_by.
-- Nothing here disables a trigger and nothing touches a table guarded by app.prevent_mutation.
--
-- Live FK graph (at the time of writing) driving delete vs keep in app.close_organization:
--   candidates  <- candidate_consents (cascade, but BEFORE DELETE prevent_mutation: a cascade would fail)
--               <- referral_candidate_links (no action), referral_candidate_requests (cascade, referral evidence)
--               <- app.referral_presentations (set null, N1 evidence), app.sticky_stops (cascade, N1 evidence)
--               <- candidate_documents <- referral_document_sources (no action)
--               <- candidate_experiences / matches / app.candidate_email_changes (cascade, operational)
--               <- privacy_requests (set null; kept as compliance records)
--     => referenced by any evidence row: anonymized (same fields as anonymize_candidate); otherwise deleted.
--   jobs        <- candidate_consents (restrict), referrals (restrict), job_terms_versions (restrict, immutable)
--               <- app.referral_presentations / app.conduct_cases (no action), app.presentation_hits (set null),
--                  app.sticky_stops (cascade, N1 evidence)
--               <- matches / app.job_client_keys (cascade, operational)
--     => referenced: closed and unpublished; otherwise deleted.
--   connections <- sync_runs (cascade), external_refs (set null): deleted, Vault secret via connections_drop_secret.
--
-- Consents are NOT revoked (unlike anonymize_candidate): revoking fires on_sharing_consent_revoked, which acts
-- on partners' referral copies. The candidate is unreachable (status deleted, no members), so nothing is
-- processed under them; the consent rows stay as proof.
--
-- Storage: candidate-documents / candidate-photos objects live under "<org id>/..."; close_organization
-- enqueues 'organization.purge_storage' and the worker removes the prefix (re-checking deleted_at).

alter table public.organizations
  add column deleted_at timestamptz,
  add column deleted_by uuid references auth.users (id) on delete set null;

-- BR-7: partner views show "Closed". deleted_by stays private (a user id).
grant select (deleted_at) on public.organizations to authenticated;

-- ---------------------------------------------------------------------------
-- Tombstone guard: deleted_at / deleted_by are written only by app.close_organization (transaction-local
-- flag naming this very row), only from null to set, never cleared. Column grants already exclude them;
-- this also covers SECURITY DEFINER paths.
-- ---------------------------------------------------------------------------
create or replace function app.guard_organization_tombstone() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if new.deleted_at is not null or new.deleted_by is not null then
      raise exception 'forbidden: organization closure is recorded by delete_organization' using errcode = '42501';
    end if;
    return new;
  end if;
  if new.deleted_at is not distinct from old.deleted_at and new.deleted_by is not distinct from old.deleted_by then
    return new;
  end if;
  if old.deleted_at is null and new.deleted_at is not null
     and coalesce(current_setting('app.organization_closing', true), '') = old.id::text then
    return new;
  end if;
  if coalesce(auth.role(), '') = 'service_role' then return new; end if;
  raise exception 'forbidden: organization closure is recorded by delete_organization' using errcode = '42501';
end $$;
revoke execute on function app.guard_organization_tombstone() from public, anon, authenticated;

create trigger organizations_tombstone_guard
  before insert or update of deleted_at, deleted_by on public.organizations
  for each row execute function app.guard_organization_tombstone();

-- ---------------------------------------------------------------------------
-- BR-4: closed orgs are out of every membership / discovery predicate.
-- Bodies are the live ones (latest: foundation / N10 migrations) plus `o.deleted_at is null`.
-- ---------------------------------------------------------------------------
create or replace function app.is_member(p_org uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.organization_memberships m
    join public.organizations o on o.id = m.organization_id
    where m.organization_id = p_org
      and m.user_id = auth.uid()
      and m.status = 'active'
      and o.suspended_at is null
      and o.deleted_at is null
  );
$$;

create or replace function app.has_role(p_org uuid, p_roles public.membership_role[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.organization_memberships m
    join public.organizations o on o.id = m.organization_id
    where m.organization_id = p_org
      and m.user_id = auth.uid()
      and m.status = 'active'
      and o.suspended_at is null
      and o.deleted_at is null
      and m.role = any (p_roles)
  );
$$;

create or replace function app.user_is_member(p_user uuid, p_org uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_user is not null and exists (
    select 1
      from public.organization_memberships m
      join public.organizations o on o.id = m.organization_id
     where m.organization_id = p_org and m.user_id = p_user
       and m.status = 'active' and o.suspended_at is null and o.deleted_at is null
  );
$$;

create or replace function app.user_sees_all(p_user uuid, p_org uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_user is not null and exists (
    select 1
      from public.organization_memberships m
      join public.organizations o on o.id = m.organization_id
     where m.organization_id = p_org and m.user_id = p_user
       and m.status = 'active' and o.suspended_at is null and o.deleted_at is null
       and m.role in ('org_admin', 'recruiter_manager')
  );
$$;

-- A closed org is 'closed' for settlement purposes: no settlement access (user_is_settling_member),
-- excluded from list_my_organizations, not_found in get_my_org_state, 'no_longer_member' for partners
-- in get_partner_job_availability.
create or replace function app.org_settlement_state(p_org uuid) returns text
language sql stable security definer set search_path = '' as $$
  select case
    when o.deleted_at is not null then 'closed'
    when o.suspended_at is null and o.terminated_at is null then null
    when o.terminated_at is not null and not app.org_has_open_obligations(o.id) then 'closed'
    else 'settlement'
  end
  from public.organizations o where o.id = p_org;
$$;

-- A closed org neither sends nor receives partner activity (job_partner_visible, guard_referral_restriction,
-- get_opportunities, conduct reports, ...). 'closed' is a new value; only admin surfaces can ever see it.
create or replace function app.org_partner_restriction(p_org uuid) returns text
language sql stable security definer set search_path = '' as $$
  select case
    when o.deleted_at is not null then 'closed'
    when o.terminated_at is not null then 'terminated'
    when o.suspended_at is not null then 'suspended'
    when exists (select 1 from app.org_sanctions s
                  where s.organization_id = o.id and s.level = 'network_hold' and s.ended_at is null) then 'network_hold'
    when not app.org_accepted_required(o.id) then 'rules_not_accepted'
    -- (N5 'network_pending' extends this function; it doesn't add a second predicate.)
  end
  from public.organizations o where o.id = p_org;
$$;

-- New matches / referrals never pair with a closed org. FOR SHARE on insert: a pairing that races a
-- closure waits for it and then sees deleted_at (the closure holds the org row FOR UPDATE).
create or replace function app.assert_pairable(p_a uuid, p_b uuid, p_is_insert boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  a public.organizations;
  b public.organizations;
begin
  if p_is_insert then
    select * into a from public.organizations where id = p_a for share;
    select * into b from public.organizations where id = p_b for share;
  else
    select * into a from public.organizations where id = p_a;
    select * into b from public.organizations where id = p_b;
  end if;
  if a.is_demo is distinct from b.is_demo then
    raise exception 'demo_boundary: demo and real organizations cannot be paired' using errcode = '42501';
  end if;
  if p_is_insert and (a.deleted_at is not null or b.deleted_at is not null) then
    raise exception 'organization_closed' using errcode = '42501';
  end if;
  if p_is_insert and (a.suspended_at is not null or b.suspended_at is not null) then
    raise exception 'organization_suspended' using errcode = '42501';
  end if;
end $$;

-- API keys of a closed org never authenticate (they are also revoked by the closure).
create or replace function public.api_key_authenticate(p_hash text)
returns table(key_id uuid, organization_id uuid, created_by uuid, allowed boolean)
language plpgsql security definer set search_path = '' as $$
declare
  k public.api_keys;
begin
  select * into k from public.api_keys a
   where a.key_hash = p_hash and a.revoked_at is null
   for update;
  if not found then return; end if;
  if not exists (
    select 1 from public.organization_memberships m join public.organizations o on o.id = m.organization_id
    where m.organization_id = k.organization_id and m.user_id = k.created_by and m.status = 'active'
      and o.suspended_at is null and o.deleted_at is null
  ) then
    return;
  end if;
  if k.window_started_at < now() - interval '1 minute' then
    update public.api_keys set window_started_at = now(), window_count = 1, last_used_at = now() where id = k.id;
    return query select k.id, k.organization_id, k.created_by, true;
  elsif k.window_count >= 120 then
    return query select k.id, k.organization_id, k.created_by, false;
  else
    update public.api_keys set window_count = window_count + 1, last_used_at = now() where id = k.id;
    return query select k.id, k.organization_id, k.created_by, true;
  end if;
end $$;

-- Invitations to a closed org are invalid (they are also deleted by the closure).
create or replace function public.accept_invitation(p_token text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_inv public.organization_invitations;
  v_email text;
  v_slug text;
begin
  if auth.uid() is null then
    raise exception 'unauthenticated' using errcode = '28000';
  end if;
  -- BR-7 exempt: the first-access gate starts once the membership exists.
  perform set_config('app.rules_gate_exempt', 'on', true);
  select email into v_email from public.profiles where id = auth.uid();
  select * into v_inv from public.organization_invitations
   where token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')
   for update;
  if not found or v_inv.status <> 'pending' then
    raise exception 'invitation_invalid' using errcode = 'P0002';
  end if;
  -- Org deletion: FOR SHARE waits for a concurrent closure, then sees deleted_at.
  perform 1 from public.organizations o where o.id = v_inv.organization_id and o.deleted_at is null for share;
  if not found then
    raise exception 'invitation_invalid' using errcode = 'P0002';
  end if;
  if v_inv.expires_at < now() then
    update public.organization_invitations set status = 'expired' where id = v_inv.id;
    raise exception 'invitation_expired' using errcode = 'P0002';
  end if;
  if lower(v_inv.email) <> lower(v_email) then
    raise exception 'invitation_email_mismatch' using errcode = '42501';
  end if;
  insert into public.organization_memberships (organization_id, user_id, role)
  values (v_inv.organization_id, auth.uid(), v_inv.role)
  on conflict (organization_id, user_id) do update set status = 'active', role = excluded.role;
  update public.organization_invitations
     set status = 'accepted', accepted_by = auth.uid()
   where id = v_inv.id;
  perform app.audit(v_inv.organization_id, 'invitation.accepted', 'invitation', v_inv.id, '{}');
  select slug into v_slug from public.organizations where id = v_inv.organization_id;
  return v_slug;
end $$;

-- Connector schedule never picks a closed org's connection (they are also deleted by the closure).
create or replace function public.enqueue_due_connector_syncs() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_count integer := 0;
  c record;
begin
  for c in
    select x.id, x.sync_interval_minutes from public.connections x
     where x.status = 'active' and x.next_sync_at <= now()
       and exists (select 1 from public.organizations o where o.id = x.organization_id and o.deleted_at is null)
     order by x.next_sync_at
     limit 200
     for update of x skip locked
  loop
    perform app.enqueue('connector.sync', c.id::text, jsonb_build_object('connection_id', c.id, 'trigger', 'schedule'));
    update public.connections set next_sync_at = now() + make_interval(mins => c.sync_interval_minutes) where id = c.id;
    v_count := v_count + 1;
  end loop;
  return v_count;
end $$;

-- ---------------------------------------------------------------------------
-- BR-3 counts (same scope as app.org_has_open_obligations: every obligation hangs off a referral).
-- ---------------------------------------------------------------------------
create or replace function app.organization_deletion_blockers(p_org uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'referrals', (
      select count(*) from public.referrals r
       where (r.source_org_id = p_org or r.target_org_id = p_org)
         and app.referral_in_settlement_scope(r.id)),
    'placements', (
      select count(*) from public.placements p
       where (p.source_org_id = p_org or p.target_org_id = p_org)
         and (p.status not in ('settled', 'cancelled')
              or (p.status = 'settled' and p.guarantee_until is not null and p.guarantee_until >= app.today_et()))),
    'disputes', (
      select count(*) from public.disputes d
       where d.status = 'open'
         and (exists (select 1 from public.referrals r where r.id = d.referral_id
                       and (r.source_org_id = p_org or r.target_org_id = p_org))
              or exists (select 1 from public.placements p where p.id = d.placement_id
                          and (p.source_org_id = p_org or p.target_org_id = p_org)))));
$$;
revoke execute on function app.organization_deletion_blockers(uuid) from public, anon, authenticated;

-- Read RPC for the settings danger zone. Active members only (org-wide counts, no record detail).
create or replace function public.organization_deletion_blockers(p_org uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'unauthenticated' using errcode = '28000'; end if;
  if p_org is null or not app.is_member(p_org) then raise exception 'not_found' using errcode = 'P0002'; end if;
  return app.organization_deletion_blockers(p_org);
end $$;
revoke execute on function public.organization_deletion_blockers(uuid) from public, anon;
grant execute on function public.organization_deletion_blockers(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- BR-5: the wipe. Internal; callers lock the org's memberships first (lock order: memberships, then the
-- organizations row), check their own preconditions, then call this.
-- ---------------------------------------------------------------------------
create or replace function app.close_organization(p_org uuid, p_actor uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_org public.organizations;
  v_keep_candidates uuid[];
  v_keep_jobs uuid[];
begin
  select * into v_org from public.organizations where id = p_org for update;
  if not found or v_org.deleted_at is not null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  -- Last line of defence; callers already checked (BR-3).
  if app.org_has_open_obligations(p_org) then
    raise exception 'open_obligations' using errcode = 'P0001';
  end if;

  -- Closing an org must not depend on the caller having accepted the Network Rules (same mechanism as
  -- delete_own_account; transaction-local, clients can't set custom GUCs).
  perform set_config('app.rules_gate_exempt', 'on', true);
  perform set_config('app.organization_closing', p_org::text, true);

  -- Operational cross-org match store (triage / feedback cascade with the match).
  delete from public.match_triage where organization_id = p_org;
  delete from public.match_feedback where organization_id = p_org;
  delete from public.matches where candidate_org_id = p_org or job_org_id = p_org;

  -- Candidates: keep (anonymized) those any evidence row points at; hard delete the rest.
  select coalesce(array_agg(c.id), '{}') into v_keep_candidates
    from public.candidates c
   where c.organization_id = p_org
     and (exists (select 1 from public.candidate_consents x where x.candidate_id = c.id)
          or exists (select 1 from public.referral_candidate_links x where x.candidate_id = c.id)
          or exists (select 1 from public.referral_candidate_requests x where x.candidate_id = c.id)
          or exists (select 1 from app.referral_presentations x where x.candidate_id = c.id)
          or exists (select 1 from app.sticky_stops x where x.candidate_id = c.id)
          or exists (select 1 from public.candidate_documents d
                       join public.referral_document_sources s on s.candidate_document_id = d.id
                      where d.candidate_id = c.id));

  delete from public.candidates
   where organization_id = p_org and not (id = any (v_keep_candidates));

  update public.candidates set
    full_name = 'Anonymized candidate', email = null, phone = null, headline = null, summary = null,
    notes = null, location_city = null, postal_code = null, tags = '{}', source_detail = null,
    status = 'deleted', anonymized_at = coalesce(anonymized_at, now()),
    photo_path = null, linkedin_url = null, has_passport = null,
    passport_countries = '{}', work_authorization = '{}', relocation_destinations = '{}'
   where organization_id = p_org and id = any (v_keep_candidates);
  delete from public.candidate_experiences where organization_id = p_org;
  update public.candidate_documents set deleted_at = coalesce(deleted_at, now()), extracted_text = null
   where organization_id = p_org;

  -- Jobs: keep (closed, unpublished) those any evidence row points at; delete the rest.
  select coalesce(array_agg(j.id), '{}') into v_keep_jobs
    from public.jobs j
   where j.organization_id = p_org
     and (exists (select 1 from public.candidate_consents x where x.job_id = j.id)
          or exists (select 1 from public.referrals x where x.job_id = j.id)
          or exists (select 1 from public.job_terms_versions x where x.job_id = j.id)
          or exists (select 1 from app.referral_presentations x where x.job_id = j.id)
          or exists (select 1 from app.conduct_cases x where x.job_id = j.id)
          or exists (select 1 from app.presentation_hits x where x.job_id = j.id)
          or exists (select 1 from app.sticky_stops x where x.job_id = j.id));

  delete from public.jobs
   where organization_id = p_org and not (id = any (v_keep_jobs));

  update public.jobs
     set status = case when status in ('closed', 'filled', 'cancelled') then status else 'closed' end,
         accepts_external_referrals = false
   where organization_id = p_org and id = any (v_keep_jobs)
     and (status not in ('closed', 'filled', 'cancelled') or accepts_external_referrals);

  -- Integrations, keys, notifications, invitations (all of them: they hold invitee emails).
  delete from public.connections where organization_id = p_org;  -- Vault secret: connections_drop_secret
  delete from public.sync_runs where organization_id = p_org;
  delete from public.external_refs where organization_id = p_org;
  update public.api_keys set revoked_at = now() where organization_id = p_org and revoked_at is null;
  delete from public.notifications where organization_id = p_org;
  delete from public.organization_invitations where organization_id = p_org;

  -- Everyone loses access; accounts stay and can create / join another org.
  delete from public.organization_memberships where organization_id = p_org;

  update public.organizations set deleted_at = now(), deleted_by = p_actor where id = p_org;

  -- Candidate files under "<org id>/" in candidate-documents / candidate-photos (worker, service role).
  perform app.enqueue('organization.purge_storage', p_org::text, jsonb_build_object('organization_id', p_org));

  -- One audit event, no PII.
  insert into public.audit_events (organization_id, actor_id, action, entity_type, entity_id, metadata)
  values (p_org, p_actor, 'organization.deleted', 'organization', p_org,
          jsonb_build_object('candidates_anonymized', coalesce(array_length(v_keep_candidates, 1), 0),
                             'jobs_closed', coalesce(array_length(v_keep_jobs, 1), 0)));
end $$;
revoke execute on function app.close_organization(uuid, uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- BR-1..BR-5: public entry point.
-- ---------------------------------------------------------------------------
create or replace function public.delete_organization(p_org uuid, p_confirm_slug text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_slug text;
begin
  if v_uid is null then raise exception 'unauthenticated' using errcode = '28000'; end if;
  if p_org is null then raise exception 'not_admin' using errcode = '42501'; end if;

  -- Lock order shared with delete_own_account: memberships, then the org row (in close_organization).
  -- Serializes against role changes, invitations being accepted and a concurrent closure.
  perform 1 from public.organization_memberships x where x.organization_id = p_org order by x.id for update;

  -- BR-1 (also hides whether the org exists from non-members).
  if not app.has_role(p_org, array['org_admin']::public.membership_role[]) then
    raise exception 'not_admin' using errcode = '42501';
  end if;

  -- BR-2: the slug, exactly (surrounding spaces ignored; slugs are lowercase).
  select o.slug into v_slug from public.organizations o where o.id = p_org;
  if p_confirm_slug is null or lower(btrim(p_confirm_slug)) is distinct from v_slug then
    raise exception 'confirm_mismatch' using errcode = 'P0001';
  end if;

  -- BR-3
  if app.org_has_open_obligations(p_org) then
    raise exception 'open_obligations' using errcode = 'P0001';
  end if;

  perform app.close_organization(p_org, v_uid);
end $$;
revoke execute on function public.delete_organization(uuid, text) from public, anon;
grant execute on function public.delete_organization(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- BR-6: delete_own_account closes the orgs where the user is the sole active member (no obligations,
-- already enforced by the blockers) through app.close_organization instead of leaving them memberless.
-- Body otherwise identical to 20261117001300_self_account_deletion.sql.
-- ---------------------------------------------------------------------------
create or replace function public.delete_own_account(p_confirm_email text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
  v_auth_email text;
  v_placeholder text;
  v_blockers jsonb;
  v_org record;
  v_successor uuid;
begin
  if v_uid is null then raise exception 'unauthenticated' using errcode = '28000'; end if;

  -- Serializes concurrent calls for the same user.
  select * into v_profile from public.profiles where id = v_uid for update;
  if not found or v_profile.deleted_at is not null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  select u.email into v_auth_email from auth.users u where u.id = v_uid for update;

  -- BR-7 first: a platform admin is never deleted, whatever was typed.
  if v_profile.is_platform_admin then
    raise exception 'platform_admin' using errcode = 'P0001';
  end if;

  -- BR-8 confirmation: the current email (login or profile copy), case-insensitive, surrounding spaces ignored.
  if p_confirm_email is null
     or lower(btrim(p_confirm_email)) not in (lower(coalesce(v_auth_email, '')), lower(v_profile.email::text)) then
    raise exception 'confirm_mismatch' using errcode = 'P0001';
  end if;

  -- Lock every membership of the orgs the user belongs to, so two admins deleting at the same time can't
  -- both see the other as the remaining admin (BR-4), and no one joins / leaves mid-check (BR-5).
  perform 1 from public.organization_memberships x
   where x.organization_id in (select m.organization_id from public.organization_memberships m where m.user_id = v_uid)
   order by x.id
   for update;

  v_blockers := app.account_deletion_blockers(v_uid);
  if jsonb_array_length(v_blockers -> 'last_admin_of') > 0 then
    raise exception 'last_admin' using errcode = 'P0001';
  end if;
  if jsonb_array_length(v_blockers -> 'open_obligations_in') > 0 then
    raise exception 'open_obligations' using errcode = 'P0001';
  end if;

  -- The right to deletion doesn't depend on accepting the Network Rules (see header).
  perform set_config('app.rules_gate_exempt', 'on', true);
  perform set_config('app.account_deletion', v_uid::text, true);

  -- Org deletion BR-6: orgs where the user is the only active member are closed (wipe + tombstone).
  for v_org in
    select m.organization_id
      from public.organization_memberships m
      join public.organizations o on o.id = m.organization_id
     where m.user_id = v_uid and m.status = 'active' and o.deleted_at is null
       and not exists (select 1 from public.organization_memberships x
                        where x.organization_id = m.organization_id and x.user_id <> v_uid and x.status = 'active')
     order by m.organization_id
  loop
    perform app.close_organization(v_org.organization_id, v_uid);
  end loop;

  -- BR-6: hand candidates / jobs over in orgs that keep active members, to the longest-standing remaining
  -- active org_admin (fallback: the longest-standing remaining active member, for an org with no admin left).
  -- Orgs left memberless keep the records as they are (data retained, unreachable).
  for v_org in
    select distinct t.organization_id
      from (select c.organization_id from public.candidates c where c.owner_id = v_uid
            union
            select j.organization_id from public.jobs j where j.owner_id = v_uid) t
  loop
    select m.user_id into v_successor
      from public.organization_memberships m
     where m.organization_id = v_org.organization_id and m.user_id <> v_uid and m.status = 'active'
     order by (m.role = 'org_admin') desc, m.created_at, m.id
     limit 1;
    if v_successor is not null then
      update public.candidates set owner_id = v_successor
       where owner_id = v_uid and organization_id = v_org.organization_id;
      update public.jobs set owner_id = v_successor
       where owner_id = v_uid and organization_id = v_org.organization_id;
    end if;
  end loop;

  -- BR-3: personal connector credentials (sync_runs cascade, external_refs set null, Vault secret dropped).
  delete from public.connections where owner_id = v_uid;
  update public.api_keys set revoked_at = now() where created_by = v_uid and revoked_at is null;
  delete from public.organization_memberships where user_id = v_uid;
  delete from public.notifications where user_id = v_uid;
  delete from public.notification_preferences where user_id = v_uid;
  delete from app.rate_limits where user_id = v_uid;

  -- BR-1: anonymize the profile.
  v_placeholder := 'deleted-' || v_uid::text || '@deleted.invalid';
  update public.profiles
     set full_name = '', email = v_placeholder::extensions.citext, headline = null,
         specialties = '{}', regions = '{}', deleted_at = now()
   where id = v_uid;

  -- BR-2: kill the login and free the original email. banned_until is a finite far-future date (GoTrue's
  -- own "permanent" ban convention) rather than 'infinity', which Go's time scanning can't read.
  update auth.users
     set email = v_placeholder, phone = null, raw_user_meta_data = '{}'::jsonb, encrypted_password = '',
         banned_until = now() + interval '100 years',
         email_change = '', email_change_token_new = '', email_change_token_current = '',
         phone_change = '', phone_change_token = '',
         confirmation_token = '', recovery_token = '', reauthentication_token = '',
         updated_at = now()
   where id = v_uid;
  delete from auth.refresh_tokens where user_id = v_uid::text;
  delete from auth.sessions where user_id = v_uid;
  delete from auth.identities where user_id = v_uid;
  delete from auth.mfa_factors where user_id = v_uid;
  delete from auth.one_time_tokens where user_id = v_uid;

  -- BR-8: one audit event, no PII.
  perform app.audit(null, 'account.deleted', 'profile', v_uid, '{}'::jsonb);
end $$;
revoke execute on function public.delete_own_account(text) from public, anon;
grant execute on function public.delete_own_account(text) to authenticated;
