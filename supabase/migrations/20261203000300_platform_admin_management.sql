-- Platform admins can make another user a platform admin, or remove that role, from /admin/users.
--
-- Until now is_platform_admin could only be changed with the service role (app.guard_profile_update).
-- public.admin_set_platform_admin is the one user-session path: platform admin only, never on yourself
-- (so the last platform admin can't lock the platform out, and nobody removes their own access by mistake),
-- never on a deleted account. The guard accepts the change only while the transaction-local flag
-- app.platform_admin_change names that very row (same mechanism as app.account_deletion; clients can't set
-- custom GUCs through PostgREST). Invited users who have no account yet are created by the server action
-- (auth.admin.inviteUserByEmail, service role), then promoted through this same RPC.

-- ---------------------------------------------------------------------------
-- Profile guard (latest body: 20261117001300_self_account_deletion.sql) + the platform-admin path.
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
     and coalesce(auth.role(), '') <> 'service_role'
     and coalesce(current_setting('app.platform_admin_change', true), '') <> old.id::text then
    raise exception 'forbidden: platform admin flag can only be changed by the platform' using errcode = '42501';
  end if;
  if new.email is distinct from old.email and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'forbidden: email is managed by authentication' using errcode = '42501';
  end if;
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Grant / revoke.
-- ---------------------------------------------------------------------------
create or replace function public.admin_set_platform_admin(p_user uuid, p_is_admin boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_admin uuid := auth.uid();
  v_profile public.profiles;
begin
  if v_admin is null then raise exception 'unauthenticated' using errcode = '28000'; end if;
  if not app.is_platform_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_user is null or p_is_admin is null then raise exception 'not_found' using errcode = 'P0002'; end if;
  if p_user = v_admin then raise exception 'admin_self' using errcode = 'P0001'; end if;

  select * into v_profile from public.profiles where id = p_user for update;
  if not found or v_profile.deleted_at is not null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if v_profile.is_platform_admin = p_is_admin then return; end if;

  perform set_config('app.platform_admin_change', p_user::text, true);
  update public.profiles set is_platform_admin = p_is_admin where id = p_user;
  perform set_config('app.platform_admin_change', '', true);

  insert into public.audit_events (organization_id, actor_id, action, entity_type, entity_id, metadata)
  values (null, v_admin, case when p_is_admin then 'platform_admin.granted' else 'platform_admin.revoked' end,
          'profile', p_user, '{}'::jsonb);
end $$;
revoke execute on function public.admin_set_platform_admin(uuid, boolean) from public, anon;
grant execute on function public.admin_set_platform_admin(uuid, boolean) to authenticated;
