-- Self-service account deletion (docs/specs/self-account-deletion/brief.md, BR-1..BR-8).
--
-- Tombstone, not a hard delete: 79+ FKs point at auth.users / profiles (many NOT NULL / NO ACTION, several
-- in immutable tables), so both rows stay with the same id and are stripped of personal data.
-- Nothing here disables a trigger and nothing touches an immutable table (app.prevent_mutation).
--
-- FK check (live, at the time of writing): nothing references organization_memberships.id, so memberships
-- are deleted (BR-3). connections.id is referenced only by sync_runs (cascade, not immutable) and
-- external_refs (set null), so connections the user owns are deleted; their Vault secret goes with them
-- (connections_drop_secret).
--
-- Rules gate (zz_rules_gate / app.enforce_rules_gate): it raises rules_acceptance_required for a signed-in
-- user with no member acceptance. The right to deletion must not depend on accepting the Network Rules, so
-- delete_own_account joins the closed exempt list with the transaction-local flag app.rules_gate_exempt
-- (same mechanism as accept_invitation; PostgREST runs one RPC per transaction and clients can't set
-- custom GUCs, so the flag can't leak).

alter table public.profiles add column deleted_at timestamptz;

-- ---------------------------------------------------------------------------
-- Profile guard (latest body: 20261107000100_foundation.sql). Adds:
--   - the deletion path: only while app.account_deletion names this very row, and only to the tombstone shape;
--   - deleted_at is never written by a client, and a deleted profile can't be edited back (a still-valid JWT
--     could otherwise rename the tombstone until it expires).
-- ---------------------------------------------------------------------------
create or replace function app.guard_profile_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  if coalesce(current_setting('app.account_deletion', true), '') = old.id::text then
    if new.deleted_at is null
       or new.email is distinct from ('deleted-' || old.id::text || '@deleted.invalid')::extensions.citext
       or new.is_platform_admin is distinct from old.is_platform_admin then
      raise exception 'forbidden: invalid account deletion' using errcode = '42501';
    end if;
    return new;
  end if;
  if old.deleted_at is not null and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'forbidden: account deleted' using errcode = '42501';
  end if;
  if new.deleted_at is distinct from old.deleted_at and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'forbidden: deletion is recorded by delete_own_account' using errcode = '42501';
  end if;
  if new.is_platform_admin is distinct from old.is_platform_admin
     and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'forbidden: platform admin flag can only be changed by the platform' using errcode = '42501';
  end if;
  if new.email is distinct from old.email and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'forbidden: email is managed by authentication' using errcode = '42501';
  end if;
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- BR-4 / BR-5 / BR-7 blockers for one user. Internal (not exposed); both RPCs below use it.
-- ---------------------------------------------------------------------------
create or replace function app.account_deletion_blockers(p_user uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    -- BR-4: last active org_admin of an org that still has other active members.
    'last_admin_of', coalesce((
      select jsonb_agg(jsonb_build_object('slug', o.slug, 'name', o.name) order by o.name)
        from public.organization_memberships m
        join public.organizations o on o.id = m.organization_id
       where m.user_id = p_user and m.status = 'active' and m.role = 'org_admin'
         and not exists (select 1 from public.organization_memberships a
                          where a.organization_id = m.organization_id and a.user_id <> p_user
                            and a.status = 'active' and a.role = 'org_admin')
         and exists (select 1 from public.organization_memberships x
                      where x.organization_id = m.organization_id and x.user_id <> p_user and x.status = 'active')
    ), '[]'::jsonb),
    -- BR-5: only active member of an org with open obligations (same test as settlement mode).
    'open_obligations_in', coalesce((
      select jsonb_agg(jsonb_build_object('slug', o.slug, 'name', o.name) order by o.name)
        from public.organization_memberships m
        join public.organizations o on o.id = m.organization_id
       where m.user_id = p_user and m.status = 'active'
         and not exists (select 1 from public.organization_memberships x
                          where x.organization_id = m.organization_id and x.user_id <> p_user and x.status = 'active')
         and app.org_has_open_obligations(o.id)
    ), '[]'::jsonb),
    -- BR-7
    'platform_admin', coalesce((select p.is_platform_admin from public.profiles p where p.id = p_user), false)
  );
$$;
revoke execute on function app.account_deletion_blockers(uuid) from public, anon, authenticated;

-- Read RPC for the profile page: what would block the caller's deletion right now.
create or replace function public.account_deletion_blockers() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'unauthenticated' using errcode = '28000'; end if;
  return app.account_deletion_blockers(auth.uid());
end $$;
revoke execute on function public.account_deletion_blockers() from public, anon;
grant execute on function public.account_deletion_blockers() to authenticated;

-- ---------------------------------------------------------------------------
-- BR-1..BR-8 in one transaction.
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

-- BR-10: a tombstone holds no personal data (empty name, placeholder email), so anyone signed in may read
-- it. Without this, teammates lose sight of it once the memberships are gone and author embeds come back
-- null instead of "Deleted user".
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or deleted_at is not null or app.shares_org_with(id) or app.is_platform_admin());
