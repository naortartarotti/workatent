-- partner-ratings (pivot phase 3): each side of a closed, once-accepted referral rates the other organization.
-- Writes only through rate_partner(); reads only through definer RPCs that apply the reveal rule (BR-5).
-- No table grants for authenticated: there is no direct path to the rows.

-- ---------------------------------------------------------------------------
-- 1. Table
-- ---------------------------------------------------------------------------
create table public.partner_ratings (
  id uuid primary key default gen_random_uuid(),
  referral_id uuid not null references public.referrals (id) on delete cascade,
  rater_org_id uuid not null references public.organizations (id) on delete cascade,
  ratee_org_id uuid not null references public.organizations (id) on delete cascade,
  direction text not null check (direction in ('to_hiring', 'to_sourcing')),
  stars smallint not null check (stars between 1 and 5),
  tags text[] not null default '{}',
  comment text check (comment is null or char_length(comment) between 1 and 500),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- BR-4: end of the edit window (hired referrals: first submission + 120 days). Null = final.
  editable_until timestamptz,
  comment_hidden_at timestamptz,
  comment_hidden_by uuid references auth.users (id) on delete set null,
  comment_hidden_reason text check (comment_hidden_reason is null or char_length(comment_hidden_reason) between 3 and 500),
  unique (referral_id, rater_org_id),
  check (rater_org_id <> ratee_org_id),
  -- BR-3: fixed tag list per direction.
  check (
    (direction = 'to_hiring'
      and tags <@ array['responsive', 'clear_feedback', 'paid_as_agreed', 'paid_late', 'not_paid']::text[])
    or (direction = 'to_sourcing'
      and tags <@ array['qualified_candidate', 'candidate_well_briefed', 'good_communication', 'candidate_dropped']::text[])
  ),
  -- At most one payment outcome.
  check (not (tags @> array['paid_as_agreed', 'paid_late']::text[] or tags @> array['paid_as_agreed', 'not_paid']::text[]
              or tags @> array['paid_late', 'not_paid']::text[])),
  check ((comment_hidden_at is null) = (comment_hidden_reason is null))
);
create index partner_ratings_ratee_idx on public.partner_ratings (ratee_org_id, created_at desc);
create index partner_ratings_rater_idx on public.partner_ratings (rater_org_id);
create trigger partner_ratings_updated_at before update on public.partner_ratings
  for each row execute function app.set_updated_at();

alter table public.partner_ratings enable row level security;
-- Deliberately no policies: authenticated reads and writes go through the RPCs below.
revoke all on public.partner_ratings from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Internal helpers (not executable by clients)
-- ---------------------------------------------------------------------------

-- BR-2: final status AND it passed through 'accepted'. Internal (same-org) referrals are never rateable.
create or replace function app.referral_rateable(p_referral uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.referrals r
     where r.id = p_referral
       and r.source_org_id <> r.target_org_id
       and r.status in ('hired', 'rejected', 'cancelled', 'withdrawn')
       and exists (select 1 from public.referral_status_events e
                    where e.referral_id = r.id and e.to_status = 'accepted')
  );
$$;

-- BR-5: when the ratings of a referral become visible to the counterpart. Both rated -> the second rating's
-- time; one rated -> first rating + 14 days; none -> null.
create or replace function app.rating_reveal_at(p_referral uuid) returns timestamptz
language sql stable security definer set search_path = '' as $$
  select case when count(*) >= 2 then max(pr.created_at)
              when count(*) = 1 then min(pr.created_at) + interval '14 days' end
    from public.partner_ratings pr where pr.referral_id = p_referral;
$$;

-- Business days strictly after p_from's local date up to and including p_to's local date (America/Toronto).
create or replace function app.business_days_between(p_from timestamptz, p_to timestamptz) returns integer
language sql stable security definer set search_path = '' as $$
  select case when p_from is null or p_to is null or p_to <= p_from then 0
    else (select count(*)::integer
            from generate_series((p_from at time zone 'America/Toronto')::date + 1,
                                 (p_to at time zone 'America/Toronto')::date, interval '1 day') g(day)
           where app.is_business_day(g.day::date)) end;
$$;

-- Who may read an org's reputation: an active member of p_viewer, and both orgs on the same side of the demo
-- boundary. The target must not be closed.
create or replace function app.assert_reputation_viewer(p_viewer uuid, p_org uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'unauthenticated' using errcode = '28000'; end if;
  if p_viewer is null or not app.is_member(p_viewer) then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_org is null or not exists (
    select 1 from public.organizations t, public.organizations v
     where t.id = p_org and v.id = p_viewer and t.deleted_at is null
       and (t.id = v.id or t.is_demo is not distinct from v.is_demo)
  ) then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
end $$;

-- Reputation core (BR-6, BR-8). Caller already authorized.
create or replace function app.org_reputation(p_org uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  with received as (
    select pr.*
      from public.partner_ratings pr
     where pr.ratee_org_id = p_org
       and app.rating_reveal_at(pr.referral_id) <= now()
  ),
  agg as (
    select count(*)::integer as n, round(avg(stars)::numeric, 2) as avg_stars from received
  ),
  tag_counts as (
    select coalesce(jsonb_object_agg(t.tag, t.c), '{}'::jsonb) as tags
      from (select unnest(tags) as tag, count(*)::integer as c from received group by 1) t
  ),
  paid as (
    select count(*) filter (where 'paid_as_agreed' = any (tags))::integer as ok,
           count(*) filter (where tags && array['paid_as_agreed', 'paid_late', 'not_paid']::text[])::integer as total
      from received
  ),
  -- BR-8 signals over the last 12 months of referrals received from partners.
  inbox as (
    select r.id, r.submitted_at,
           (select min(e.created_at) from public.referral_status_events e
             where e.referral_id = r.id and e.actor_side = 'target') as first_response_at,
           exists (select 1 from public.referral_status_events e
                    where e.referral_id = r.id and e.actor_side = 'target') as answered,
           -- Withdrawn by the source before any answer: not counted against the receiver.
           exists (select 1 from public.referral_status_events e
                    where e.referral_id = r.id and e.to_status = 'withdrawn'
                      and not exists (select 1 from public.referral_status_events e2
                                       where e2.referral_id = r.id and e2.actor_side = 'target'
                                         and e2.created_at <= e.created_at)) as withdrawn_unanswered
      from public.referrals r
     where r.target_org_id = p_org and r.source_org_id <> r.target_org_id
       and r.submitted_at >= now() - interval '12 months'
  ),
  signals as (
    select count(*) filter (where not withdrawn_unanswered)::integer as received_count,
           count(*) filter (where answered)::integer as answered_count,
           percentile_cont(0.5) within group (order by app.business_days_between(submitted_at, first_response_at))
             filter (where first_response_at is not null) as median_days
      from inbox
  ),
  hires as (
    select count(*) filter (where r.target_org_id = p_org)::integer as as_hiring,
           count(*) filter (where r.source_org_id = p_org)::integer as as_sourcing
      from public.referrals r
     where r.status = 'hired' and r.source_org_id <> r.target_org_id
       and (r.target_org_id = p_org or r.source_org_id = p_org)
  )
  select jsonb_build_object(
    'org_id', p_org,
    'rating_count', agg.n,
    'avg_stars', case when agg.n >= 3 then agg.avg_stars end,
    'tag_counts', tag_counts.tags,
    'paid_rated_count', paid.total,
    'paid_as_agreed_rate', case when paid.total > 0 then round(paid.ok::numeric / paid.total, 4) end,
    'received_referrals', signals.received_count,
    'answered_rate', case when signals.received_count > 0
                          then round(least(signals.answered_count, signals.received_count)::numeric / signals.received_count, 4) end,
    'median_first_response_business_days', signals.median_days,
    'hires_count', hires.as_hiring + hires.as_sourcing,
    'hires_as_hiring', hires.as_hiring,
    'hires_as_sourcing', hires.as_sourcing
  )
  from agg, tag_counts, paid, signals, hires;
$$;

revoke execute on function app.referral_rateable(uuid), app.rating_reveal_at(uuid),
  app.business_days_between(timestamptz, timestamptz), app.assert_reputation_viewer(uuid, uuid),
  app.org_reputation(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Write: rate_partner (BR-3, BR-4, BR-10)
-- ---------------------------------------------------------------------------
create or replace function public.rate_partner(p_org uuid, p_referral uuid, p_stars integer, p_tags text[], p_comment text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  r public.referrals;
  v_side text;
  v_direction text;
  v_ratee uuid;
  v_tags text[];
  v_comment text;
  v_existing public.partner_ratings;
  v_id uuid;
begin
  if v_uid is null then raise exception 'unauthenticated' using errcode = '28000'; end if;
  if p_org is null or p_referral is null or not app.is_member(p_org) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  -- Serialize the two sides of the same referral (reveal timing) and pin the status.
  select * into r from public.referrals where id = p_referral for share;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  if r.source_org_id = p_org and app.sees_referral_as_source(r.id) then
    v_side := 'source'; v_direction := 'to_hiring'; v_ratee := r.target_org_id;
  elsif r.target_org_id = p_org and app.sees_referral_as_target(r.id) then
    v_side := 'target'; v_direction := 'to_sourcing'; v_ratee := r.source_org_id;
  else
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if not app.referral_rateable(r.id) then raise exception 'not_rateable' using errcode = 'P0001'; end if;

  if p_stars is null or p_stars not between 1 and 5 then raise exception 'invalid_rating' using errcode = '22023'; end if;
  v_tags := coalesce(array(select distinct t from unnest(coalesce(p_tags, '{}'::text[])) t where t is not null order by t), '{}');
  if (v_direction = 'to_hiring'
        and not v_tags <@ array['responsive', 'clear_feedback', 'paid_as_agreed', 'paid_late', 'not_paid']::text[])
     or (v_direction = 'to_sourcing'
        and not v_tags <@ array['qualified_candidate', 'candidate_well_briefed', 'good_communication', 'candidate_dropped']::text[])
     or v_tags @> array['paid_as_agreed', 'paid_late']::text[] or v_tags @> array['paid_as_agreed', 'not_paid']::text[]
     or v_tags @> array['paid_late', 'not_paid']::text[] then
    raise exception 'invalid_rating_tags' using errcode = '22023';
  end if;
  v_comment := nullif(btrim(p_comment), '');
  if v_comment is not null and char_length(v_comment) > 500 then
    raise exception 'invalid_rating' using errcode = '22023';
  end if;

  select * into v_existing from public.partner_ratings
   where referral_id = r.id and rater_org_id = p_org for update;

  if found then
    -- BR-4: only hired referrals, within the window.
    if r.status <> 'hired' or v_existing.editable_until is null or now() >= v_existing.editable_until then
      raise exception 'rating_final' using errcode = 'P0001';
    end if;
    update public.partner_ratings
       set stars = p_stars, tags = v_tags, comment = v_comment,
           -- A changed comment is new text: an earlier moderation decision does not apply to it.
           comment_hidden_at = case when v_comment is not distinct from v_existing.comment then comment_hidden_at end,
           comment_hidden_by = case when v_comment is not distinct from v_existing.comment then comment_hidden_by end,
           comment_hidden_reason = case when v_comment is not distinct from v_existing.comment then comment_hidden_reason end
     where id = v_existing.id;
    perform app.audit(p_org, 'rating.updated', 'partner_rating', v_existing.id,
      jsonb_build_object('referral_id', r.id, 'stars', p_stars));
    return jsonb_build_object('id', v_existing.id, 'created', false);
  end if;

  insert into public.partner_ratings (referral_id, rater_org_id, ratee_org_id, direction, stars, tags, comment,
                                      created_by, editable_until)
  values (r.id, p_org, v_ratee, v_direction, p_stars, v_tags, v_comment, v_uid,
          case when r.status = 'hired' then now() + interval '120 days' end)
  returning id into v_id;

  perform app.audit(p_org, 'rating.created', 'partner_rating', v_id,
    jsonb_build_object('referral_id', r.id, 'stars', p_stars, 'direction', v_direction));

  if exists (select 1 from public.partner_ratings x where x.referral_id = r.id and x.rater_org_id = v_ratee) then
    perform app.notify_org(v_ratee, 'rating.revealed', 'Partner ratings revealed',
      'Both sides rated this referral: ' || r.job_title_snapshot || '. You can now see their rating.',
      '/referrals/' || r.id);
  else
    perform app.notify_org(v_ratee, 'rating.received', 'Your partner rated you',
      'Rate them back to see their rating for ' || r.job_title_snapshot || '. It is revealed when you rate, or in 14 days.',
      '/referrals/' || r.id);
  end if;

  return jsonb_build_object('id', v_id, 'created', true);
end $$;
revoke execute on function public.rate_partner(uuid, uuid, integer, text[], text) from public, anon;
grant execute on function public.rate_partner(uuid, uuid, integer, text[], text) to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Read: get_referral_ratings (BR-5)
-- ---------------------------------------------------------------------------
create or replace function public.get_referral_ratings(p_org uuid, p_referral uuid)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  r public.referrals;
  v_side text;
  v_ratee uuid;
  v_own public.partner_ratings;
  v_other public.partner_ratings;
  v_reveal timestamptz;
  v_rateable boolean;
  v_own_json jsonb;
  v_other_json jsonb;
begin
  if auth.uid() is null then raise exception 'unauthenticated' using errcode = '28000'; end if;
  if p_org is null or p_referral is null or not app.is_member(p_org) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  select * into r from public.referrals where id = p_referral;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  if r.source_org_id = p_org and app.sees_referral_as_source(r.id) then
    v_side := 'source'; v_ratee := r.target_org_id;
  elsif r.target_org_id = p_org and app.sees_referral_as_target(r.id) then
    v_side := 'target'; v_ratee := r.source_org_id;
  else
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  v_rateable := app.referral_rateable(r.id);
  select * into v_own from public.partner_ratings where referral_id = r.id and rater_org_id = p_org;
  select * into v_other from public.partner_ratings where referral_id = r.id and rater_org_id = v_ratee;
  v_reveal := app.rating_reveal_at(r.id);

  if v_own.id is not null then
    v_own_json := jsonb_build_object(
      'id', v_own.id, 'stars', v_own.stars, 'tags', to_jsonb(v_own.tags), 'comment', v_own.comment,
      'comment_hidden', v_own.comment_hidden_at is not null,
      'created_at', v_own.created_at, 'updated_at', v_own.updated_at,
      'editable_until', case when r.status = 'hired' then v_own.editable_until end,
      'editable', r.status = 'hired' and v_own.editable_until is not null and now() < v_own.editable_until);
  end if;

  if v_other.id is not null then
    if v_reveal <= now() then
      v_other_json := jsonb_build_object(
        'state', 'visible', 'stars', v_other.stars, 'tags', to_jsonb(v_other.tags),
        'comment', case when v_other.comment_hidden_at is null then v_other.comment end,
        'comment_hidden', v_other.comment_hidden_at is not null,
        'created_at', v_other.created_at, 'updated_at', v_other.updated_at);
    else
      v_other_json := jsonb_build_object('state', 'hidden', 'reveal_at', v_reveal);
    end if;
  end if;

  return jsonb_build_object(
    'referral_id', r.id,
    'side', v_side,
    'direction', case v_side when 'source' then 'to_hiring' else 'to_sourcing' end,
    'ratee_org_id', v_ratee,
    'rateable', v_rateable,
    'can_rate', v_rateable and v_own.id is null,
    'own', v_own_json,
    'counterpart', v_other_json);
end $$;
revoke execute on function public.get_referral_ratings(uuid, uuid) from public, anon;
grant execute on function public.get_referral_ratings(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Read: reputation (BR-6, BR-7, BR-8)
-- ---------------------------------------------------------------------------
create or replace function public.get_org_reputation(p_viewer_org uuid, p_org uuid)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.assert_reputation_viewer(p_viewer_org, p_org);
  return app.org_reputation(p_org);
end $$;
revoke execute on function public.get_org_reputation(uuid, uuid) from public, anon;
grant execute on function public.get_org_reputation(uuid, uuid) to authenticated;

-- Batch summary for card lists (match cards, received referrals): avoids one call per card.
-- Orgs the viewer may not see are silently skipped.
create or replace function public.get_org_reputation_summaries(p_viewer_org uuid, p_orgs uuid[])
returns table (org_id uuid, rating_count integer, avg_stars numeric, paid_as_agreed_rate numeric, hires_count integer)
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'unauthenticated' using errcode = '28000'; end if;
  if p_viewer_org is null or not app.is_member(p_viewer_org) then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_orgs is null or cardinality(p_orgs) = 0 then return; end if;
  if cardinality(p_orgs) > 100 then raise exception 'invalid_input' using errcode = '22023'; end if;
  return query
    with ids as (
      select distinct t.id
        from public.organizations t, public.organizations v
       where t.id = any (p_orgs) and v.id = p_viewer_org and t.deleted_at is null
         and (t.id = v.id or t.is_demo is not distinct from v.is_demo)
    ),
    rep as (select ids.id, app.org_reputation(ids.id) as j from ids)
    select rep.id,
           (rep.j->>'rating_count')::integer,
           (rep.j->>'avg_stars')::numeric,
           (rep.j->>'paid_as_agreed_rate')::numeric,
           (rep.j->>'hires_count')::integer
      from rep;
end $$;
revoke execute on function public.get_org_reputation_summaries(uuid, uuid[]) from public, anon;
grant execute on function public.get_org_reputation_summaries(uuid, uuid[]) to authenticated;

-- Revealed, non-hidden comments received by p_org. No rater identity (BR-7: "a partner").
create or replace function public.list_org_reviews(p_viewer_org uuid, p_org uuid, p_limit integer default 20, p_offset integer default 0)
returns table (stars smallint, tags text[], comment text, direction text, created_at timestamptz, total_count bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.assert_reputation_viewer(p_viewer_org, p_org);
  return query
    select pr.stars, pr.tags, pr.comment, pr.direction, pr.created_at, count(*) over ()
      from public.partner_ratings pr
     where pr.ratee_org_id = p_org
       and pr.comment is not null and pr.comment_hidden_at is null
       and app.rating_reveal_at(pr.referral_id) <= now()
     order by pr.created_at desc, pr.id
     limit least(greatest(coalesce(p_limit, 20), 1), 50)
    offset greatest(coalesce(p_offset, 0), 0);
end $$;
revoke execute on function public.list_org_reviews(uuid, uuid, integer, integer) from public, anon;
grant execute on function public.list_org_reviews(uuid, uuid, integer, integer) to authenticated;

-- ---------------------------------------------------------------------------
-- 6. Admin moderation (BR-9): hide a comment, never the stars.
-- ---------------------------------------------------------------------------
create or replace function public.admin_list_rating_comments(p_only_visible boolean default true, p_limit integer default 50, p_offset integer default 0)
returns table (id uuid, referral_id uuid, rater_org_id uuid, rater_org_name text, ratee_org_id uuid, ratee_org_name text,
               direction text, stars smallint, tags text[], comment text, created_at timestamptz,
               comment_hidden_at timestamptz, comment_hidden_reason text, total_count bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'unauthenticated' using errcode = '28000'; end if;
  if not app.is_platform_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  return query
    select pr.id, pr.referral_id, pr.rater_org_id, ro.name, pr.ratee_org_id, eo.name, pr.direction, pr.stars, pr.tags,
           pr.comment, pr.created_at, pr.comment_hidden_at, pr.comment_hidden_reason, count(*) over ()
      from public.partner_ratings pr
      join public.organizations ro on ro.id = pr.rater_org_id
      join public.organizations eo on eo.id = pr.ratee_org_id
     where pr.comment is not null
       and (not coalesce(p_only_visible, true) or pr.comment_hidden_at is null)
     order by pr.created_at desc, pr.id
     limit least(greatest(coalesce(p_limit, 50), 1), 100)
    offset greatest(coalesce(p_offset, 0), 0);
end $$;
revoke execute on function public.admin_list_rating_comments(boolean, integer, integer) from public, anon;
grant execute on function public.admin_list_rating_comments(boolean, integer, integer) to authenticated;

create or replace function public.admin_hide_rating_comment(p_rating uuid, p_reason text)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_reason text := btrim(p_reason);
  v public.partner_ratings;
begin
  if auth.uid() is null then raise exception 'unauthenticated' using errcode = '28000'; end if;
  if not app.is_platform_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if v_reason is null or char_length(v_reason) not between 3 and 500 then
    raise exception 'invalid_input' using errcode = '22023';
  end if;
  select * into v from public.partner_ratings where id = p_rating for update;
  if not found or v.comment is null then raise exception 'not_found' using errcode = 'P0002'; end if;
  if v.comment_hidden_at is not null then return; end if;
  update public.partner_ratings
     set comment_hidden_at = now(), comment_hidden_by = auth.uid(), comment_hidden_reason = v_reason
   where id = v.id;
  insert into public.audit_events (organization_id, actor_id, action, entity_type, entity_id, metadata)
  values (null, auth.uid(), 'rating.comment_hidden', 'partner_rating', v.id,
          jsonb_build_object('referral_id', v.referral_id, 'ratee_org_id', v.ratee_org_id));
end $$;
revoke execute on function public.admin_hide_rating_comment(uuid, text) from public, anon;
grant execute on function public.admin_hide_rating_comment(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 7. "Rate your partner" notification + edit window when a referral becomes rateable (BR-10)
-- ---------------------------------------------------------------------------
create or replace function app.on_referral_rateable() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status is not distinct from old.status
     or new.status not in ('hired', 'rejected', 'cancelled', 'withdrawn')
     or not app.referral_rateable(new.id) then
    return null;
  end if;

  -- A referral that becomes hired after a rating (e.g. hire established later) opens the BR-4 window.
  if new.status = 'hired' then
    update public.partner_ratings
       set editable_until = created_at + interval '120 days'
     where referral_id = new.id and editable_until is null;
  end if;

  -- Notify once per referral: only on the first move into a final status.
  if old.status not in ('hired', 'rejected', 'cancelled', 'withdrawn') then
    perform app.notify_org(new.source_org_id, 'rating.requested', 'Rate your partner',
      'This referral is closed: ' || new.job_title_snapshot || '. Tell the network how working with this partner went.',
      '/referrals/' || new.id);
    perform app.notify_org(new.target_org_id, 'rating.requested', 'Rate your partner',
      'This referral is closed: ' || new.job_title_snapshot || '. Tell the network how working with this partner went.',
      '/referrals/' || new.id);
  end if;
  return null;
end $$;
revoke execute on function app.on_referral_rateable() from public, anon, authenticated;

create trigger referrals_rateable_notify
  after update of status on public.referrals
  for each row execute function app.on_referral_rateable();
