-- Platform admins can delete a user's account and every piece of personal data tied to it.
--
-- Same tombstone as delete_own_account (20261117001300 / 20261117001400): 79+ FKs point at auth.users /
-- profiles, several from immutable tables, so the rows stay with the same id and are stripped of personal
-- data; login killed, memberships / notifications / connectors / sessions removed; orgs where the user is
-- the sole active member are closed through app.close_organization.
--
-- The wipe moves into app.erase_account(p_user, p_actor) so both entry points share one body.
-- Differences of the admin path (public.admin_delete_user):
--   - caller must be a platform admin; target can't be the caller nor another platform admin;
--   - confirmation is the target's email;
--   - "last org_admin of an org with other members" doesn't block: the longest-standing remaining active
--     member is promoted to org_admin first, so the org is never left without an admin;
--   - "sole member of an org with open obligations" still blocks (closing it would break settlement).

-- ---------------------------------------------------------------------------
-- Internal wipe. Callers lock the profile + memberships and check their own preconditions first.
-- Body = delete_own_account (20261117001400) from the rules-gate flag down, with the actor parameterised.
-- ---------------------------------------------------------------------------
create or replace function app.erase_account(p_user uuid, p_actor uuid, p_action text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_placeholder text;
  v_org record;
  v_successor uuid;
begin
  perform set_config('app.rules_gate_exempt', 'on', true);
  perform set_config('app.account_deletion', p_user::text, true);

  -- Orgs where the user is the only active member are closed (wipe + tombstone).
  for v_org in
    select m.organization_id
      from public.organization_memberships m
      join public.organizations o on o.id = m.organization_id
     where m.user_id = p_user and m.status = 'active' and o.deleted_at is null
       and not exists (select 1 from public.organization_memberships x
                        where x.organization_id = m.organization_id and x.user_id <> p_user and x.status = 'active')
     order by m.organization_id
  loop
    perform app.close_organization(v_org.organization_id, p_actor);
  end loop;

  -- Hand candidates / jobs over in orgs that keep active members.
  for v_org in
    select distinct t.organization_id
      from (select c.organization_id from public.candidates c where c.owner_id = p_user
            union
            select j.organization_id from public.jobs j where j.owner_id = p_user) t
  loop
    v_successor := null;
    select m.user_id into v_successor
      from public.organization_memberships m
     where m.organization_id = v_org.organization_id and m.user_id <> p_user and m.status = 'active'
     order by (m.role = 'org_admin') desc, m.created_at, m.id
     limit 1;
    if v_successor is not null then
      update public.candidates set owner_id = v_successor
       where owner_id = p_user and organization_id = v_org.organization_id;
      update public.jobs set owner_id = v_successor
       where owner_id = p_user and organization_id = v_org.organization_id;
    end if;
  end loop;

  delete from public.connections where owner_id = p_user;
  update public.api_keys set revoked_at = now() where created_by = p_user and revoked_at is null;
  delete from public.organization_memberships where user_id = p_user;
  delete from public.notifications where user_id = p_user;
  delete from public.notification_preferences where user_id = p_user;
  delete from app.rate_limits where user_id = p_user;

  v_placeholder := 'deleted-' || p_user::text || '@deleted.invalid';
  update public.profiles
     set full_name = '', email = v_placeholder::extensions.citext, headline = null,
         specialties = '{}', regions = '{}', deleted_at = now()
   where id = p_user;

  update auth.users
     set email = v_placeholder, phone = null, raw_user_meta_data = '{}'::jsonb, encrypted_password = '',
         banned_until = now() + interval '100 years',
         email_change = '', email_change_token_new = '', email_change_token_current = '',
         phone_change = '', phone_change_token = '',
         confirmation_token = '', recovery_token = '', reauthentication_token = '',
         updated_at = now()
   where id = p_user;
  delete from auth.refresh_tokens where user_id = p_user::text;
  delete from auth.sessions where user_id = p_user;
  delete from auth.identities where user_id = p_user;
  delete from auth.mfa_factors where user_id = p_user;
  delete from auth.one_time_tokens where user_id = p_user;

  -- One audit event, no PII.
  insert into public.audit_events (organization_id, actor_id, action, entity_type, entity_id, metadata)
  values (null, p_actor, p_action, 'profile', p_user, '{}'::jsonb);
end $$;
revoke execute on function app.erase_account(uuid, uuid, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Self-service path: unchanged behaviour, wipe delegated to app.erase_account.
-- ---------------------------------------------------------------------------
create or replace function public.delete_own_account(p_confirm_email text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
  v_auth_email text;
  v_blockers jsonb;
begin
  if v_uid is null then raise exception 'unauthenticated' using errcode = '28000'; end if;

  select * into v_profile from public.profiles where id = v_uid for update;
  if not found or v_profile.deleted_at is not null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  select u.email into v_auth_email from auth.users u where u.id = v_uid for update;

  if v_profile.is_platform_admin then
    raise exception 'platform_admin' using errcode = 'P0001';
  end if;

  if p_confirm_email is null
     or lower(btrim(p_confirm_email)) not in (lower(coalesce(v_auth_email, '')), lower(v_profile.email::text)) then
    raise exception 'confirm_mismatch' using errcode = 'P0001';
  end if;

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

  perform app.erase_account(v_uid, v_uid, 'account.deleted');
end $$;
revoke execute on function public.delete_own_account(text) from public, anon;
grant execute on function public.delete_own_account(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Admin path.
-- ---------------------------------------------------------------------------
create or replace function public.admin_delete_user(p_user uuid, p_confirm_email text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_admin uuid := auth.uid();
  v_profile public.profiles;
  v_auth_email text;
  v_blockers jsonb;
  v_org record;
  v_successor uuid;
begin
  if v_admin is null then raise exception 'unauthenticated' using errcode = '28000'; end if;
  if not app.is_platform_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_user is null then raise exception 'not_found' using errcode = 'P0002'; end if;
  if p_user = v_admin then raise exception 'self_delete' using errcode = 'P0001'; end if;

  select * into v_profile from public.profiles where id = p_user for update;
  if not found or v_profile.deleted_at is not null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  select u.email into v_auth_email from auth.users u where u.id = p_user for update;

  if v_profile.is_platform_admin then
    raise exception 'platform_admin' using errcode = 'P0001';
  end if;

  if p_confirm_email is null
     or lower(btrim(p_confirm_email)) not in (lower(coalesce(v_auth_email, '')), lower(v_profile.email::text)) then
    raise exception 'confirm_mismatch' using errcode = 'P0001';
  end if;

  -- Same lock order as delete_own_account / delete_organization: memberships, then org rows.
  perform 1 from public.organization_memberships x
   where x.organization_id in (select m.organization_id from public.organization_memberships m where m.user_id = p_user)
   order by x.id
   for update;

  v_blockers := app.account_deletion_blockers(p_user);
  if jsonb_array_length(v_blockers -> 'open_obligations_in') > 0 then
    raise exception 'open_obligations' using errcode = 'P0001';
  end if;

  -- Orgs where the user is the last active org_admin but other active members remain: promote the
  -- longest-standing remaining active member so the org keeps an admin.
  for v_org in
    select m.organization_id
      from public.organization_memberships m
     where m.user_id = p_user and m.status = 'active' and m.role = 'org_admin'
       and not exists (select 1 from public.organization_memberships a
                        where a.organization_id = m.organization_id and a.user_id <> p_user
                          and a.status = 'active' and a.role = 'org_admin')
  loop
    v_successor := null;
    select x.user_id into v_successor
      from public.organization_memberships x
     where x.organization_id = v_org.organization_id and x.user_id <> p_user and x.status = 'active'
     order by (x.role = 'recruiter_manager') desc, x.created_at, x.id
     limit 1;
    if v_successor is not null then
      update public.organization_memberships set role = 'org_admin'
       where organization_id = v_org.organization_id and user_id = v_successor;
      insert into public.audit_events (organization_id, actor_id, action, entity_type, entity_id, metadata)
      values (v_org.organization_id, v_admin, 'membership.promoted_on_account_deletion', 'profile', v_successor,
              jsonb_build_object('deleted_user', p_user));
    end if;
  end loop;

  perform app.erase_account(p_user, v_admin, 'account.deleted_by_admin');
end $$;
revoke execute on function public.admin_delete_user(uuid, text) from public, anon;
grant execute on function public.admin_delete_user(uuid, text) to authenticated;
