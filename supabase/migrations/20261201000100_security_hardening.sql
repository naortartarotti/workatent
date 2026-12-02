-- Security hardening (audit 2026-12-01).
--
-- 1. Anonymous rate limiting for the auth Server Actions (sign-in, sign-up, password reset).
--    Those actions call Supabase Auth from the Next server, so GoTrue's per-IP limits only ever see
--    the server's egress IP. The app now throttles per client IP and per email before calling Auth.
--    Keys are SHA-256 hashes computed by the app (no raw IPs or emails are stored). The function is
--    service_role only: the browser can never consume or reset someone else's budget.
-- 2. candidates.linkedin_url gets a database check that it is an http(s) URL (it was only validated
--    in Zod, while members can update candidates directly through PostgREST under RLS, so a
--    `javascript:` value could reach an <a href>). Same rule as the ingest schema, so imports keep working.
-- 3. candidate_documents INSERT is limited to the upload columns. Before, a member could insert a row
--    with scan_status = 'clean' and forged extracted_text through PostgREST and attach it to a
--    referral before the virus scan ran (submit_referral only checks scan_status). storage_path must
--    also live under the row's own {organization_id}/{candidate_id}/ prefix, because the
--    referral.copy_documents worker downloads it with the service role.
-- 4. referral_messages INSERT is limited to the content columns: created_at (thread evidence in
--    disputes) can no longer be backdated by the author.
-- 5. organization_invitations: members may only revoke a pending invitation (no reviving an accepted
--    or revoked one with a new token / expiry outside create_invitation's audit trail).
--    privacy_requests can no longer be deleted (compliance evidence).
-- 6. consume_rate_limit: a caller could create unbounded rows by looping over bucket names and window
--    sizes. More than 500 windows in a day for one user now counts as limited.

-- ---------------------------------------------------------------------------
-- 1
-- ---------------------------------------------------------------------------
create table app.anon_rate_limits (
  key_hash text not null check (key_hash ~ '^[0-9a-f]{64}$'),
  bucket text not null check (bucket ~ '^[a-z0-9_.:-]{1,64}$'),
  window_start timestamptz not null,
  hits integer not null default 0,
  primary key (key_hash, bucket, window_start)
);
alter table app.anon_rate_limits enable row level security; -- no policies: only reachable via the function below
create index anon_rate_limits_window_idx on app.anon_rate_limits (window_start);

create or replace function public.consume_anon_rate_limit(p_key_hash text, p_bucket text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_window timestamptz;
  v_hits integer;
begin
  if p_limit < 1 or p_limit > 10000 or p_window_seconds < 1 or p_window_seconds > 86400 then
    raise exception 'invalid_rate_limit' using errcode = '22023';
  end if;
  v_window := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  insert into app.anon_rate_limits as r (key_hash, bucket, window_start, hits)
  values (p_key_hash, p_bucket, v_window, 1)
  on conflict (key_hash, bucket, window_start) do update set hits = r.hits + 1
  returning hits into v_hits;
  -- Opportunistic cleanup keeps the table small (indexed on window_start).
  if random() < 0.02 then
    delete from app.anon_rate_limits where window_start < now() - interval '1 day';
  end if;
  return v_hits <= p_limit;
end $$;

revoke execute on function public.consume_anon_rate_limit(text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_anon_rate_limit(text, text, integer, integer) to service_role;

-- ---------------------------------------------------------------------------
-- 2 (NOT VALID: existing rows are not re-checked, every new write is)
-- ---------------------------------------------------------------------------
alter table public.candidates
  add constraint candidates_linkedin_url_http
  check (linkedin_url is null or linkedin_url ~* '^https?://[^\s]+$') not valid;

-- ---------------------------------------------------------------------------
-- 3
-- ---------------------------------------------------------------------------
revoke insert on public.candidate_documents from authenticated, anon;
grant insert (organization_id, candidate_id, storage_path, file_name, mime_type, size_bytes, sha256, uploaded_by)
  on public.candidate_documents to authenticated;
alter table public.candidate_documents
  add constraint candidate_documents_path_scope
  check (storage_path ~ ('^' || organization_id::text || '/' || candidate_id::text || '/[0-9a-f-]{36}\.(pdf|docx)$')) not valid;

-- ---------------------------------------------------------------------------
-- 4
-- ---------------------------------------------------------------------------
revoke insert on public.referral_messages from authenticated, anon;
grant insert (referral_id, author_id, author_side, body) on public.referral_messages to authenticated;

-- ---------------------------------------------------------------------------
-- 5
-- ---------------------------------------------------------------------------
revoke update on public.organization_invitations from authenticated, anon;
grant update (status) on public.organization_invitations to authenticated;

-- SECURITY INVOKER on purpose: current_user is then the caller's role. Direct PostgREST writes run as
-- `authenticated`; SECURITY DEFINER RPCs (accept_invitation, create_invitation) run as their owner
-- and the worker as service_role, so neither is limited.
create or replace function app.guard_invitation_member_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user in ('authenticated', 'anon') and not (old.status = 'pending' and new.status = 'revoked') then
    raise exception 'invitation_update_not_allowed' using errcode = '42501';
  end if;
  return new;
end $$;

drop trigger if exists organization_invitations_member_update on public.organization_invitations;
create trigger organization_invitations_member_update
  before update on public.organization_invitations
  for each row execute function app.guard_invitation_member_update();

revoke delete on public.privacy_requests from authenticated, anon;

-- ---------------------------------------------------------------------------
-- 6 (latest body: 20261108000100; only the per-user cap is new)
-- ---------------------------------------------------------------------------
create or replace function public.consume_rate_limit(p_bucket text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_window timestamptz;
  v_hits integer;
begin
  if v_uid is null then raise exception 'unauthenticated' using errcode = '28000'; end if;
  if p_limit < 1 or p_limit > 10000 or p_window_seconds < 1 or p_window_seconds > 86400 then
    raise exception 'invalid_rate_limit' using errcode = '22023';
  end if;
  -- Opportunistic cleanup of this user's expired windows keeps the table small.
  delete from app.rate_limits where user_id = v_uid and window_start < now() - interval '1 day';
  -- Bound the rows one user can create (bucket names and window sizes are caller-chosen).
  if (select count(*) from app.rate_limits where user_id = v_uid) >= 500 then
    return false;
  end if;
  v_window := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  insert into app.rate_limits as r (user_id, bucket, window_start, hits)
  values (v_uid, p_bucket, v_window, 1)
  on conflict (user_id, bucket, window_start) do update set hits = r.hits + 1
  returning hits into v_hits;
  return v_hits <= p_limit;
end $$;
revoke execute on function public.consume_rate_limit(text, integer, integer) from public, anon;
grant execute on function public.consume_rate_limit(text, integer, integer) to authenticated;
