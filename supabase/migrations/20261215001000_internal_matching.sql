-- internal-matching (pivot phase 2): an org's candidates are also matched against its OWN active jobs.
-- A match is internal when candidate_org_id = job_org_id (BR-2). Internal matches are visible only to that
-- org: every projection that exposes matches to the job side or to another org excludes them.

-- BR-1: allow same-org pairs in the match store.
alter table public.matches drop constraint if exists matches_check;

create index if not exists matches_internal_job_idx
  on public.matches (job_id) where candidate_org_id = job_org_id and expired_at is null;

-- BR-3: inactive job → expire all its matches; not accepting external referrals → expire only the external
-- ones; an active job is (re)computed by the worker (internal always, external when open to partners).
create or replace function app.on_job_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status <> 'active' then
    update public.matches set expired_at = now()
     where job_id = new.id and expired_at is null;
    return new;
  end if;
  if not new.accepts_external_referrals then
    update public.matches set expired_at = now()
     where job_id = new.id and expired_at is null and candidate_org_id <> job_org_id;
  end if;
  perform app.enqueue('match.job', new.id::text, jsonb_build_object('job_id', new.id), '2 seconds');
  return new;
end $$;

-- BR-4: internal pairs are always allowed (same org, so the demo boundary holds trivially). Inserting
-- for a closed or suspended org is still refused.
create or replace function app.assert_pairable(p_a uuid, p_b uuid, p_is_insert boolean)
returns void language plpgsql security definer set search_path = '' as $$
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
  if p_a is distinct from p_b and a.is_demo is distinct from b.is_demo then
    raise exception 'demo_boundary: demo and real organizations cannot be paired' using errcode = '42501';
  end if;
  if p_is_insert and (a.deleted_at is not null or b.deleted_at is not null) then
    raise exception 'organization_closed' using errcode = '42501';
  end if;
  if p_is_insert and (a.suspended_at is not null or b.suspended_at is not null) then
    raise exception 'organization_suspended' using errcode = '42501';
  end if;
end $$;

-- Own-match check used by set_match_triage: internal matches (own active job) are triageable even when the
-- org is partner-restricted; external ones keep the N2/N10 rules.
create or replace function app.assert_own_match(p_org uuid, p_match uuid)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if not app.is_member(p_org) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.matches m
      join public.jobs j on j.id = m.job_id
     where m.id = p_match and m.candidate_org_id = p_org
       and app.can_access_candidate(m.candidate_id)
       and (
         (m.job_org_id = p_org and j.organization_id = p_org and j.status = 'active')
         or (m.job_org_id <> p_org and app.org_partner_restriction(p_org) is null and app.job_partner_visible(j))
       )) then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
end $$;

create or replace function public.mark_matches_seen(p_org uuid, p_matches uuid[])
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_restricted boolean;
begin
  if not app.is_member(p_org) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if cardinality(p_matches) > 500 then
    raise exception 'too_many' using errcode = '22023';
  end if;
  v_restricted := app.org_partner_restriction(p_org) is not null;  -- N10: partner rows hidden, internal ones not
  insert into public.match_triage as t (match_id, organization_id, seen_at, updated_by)
  select m.id, p_org, now(), auth.uid()
  from public.matches m
  join public.jobs j on j.id = m.job_id
  where m.id = any (p_matches) and m.candidate_org_id = p_org and app.can_access_candidate(m.candidate_id)
    and ((m.job_org_id = p_org and j.organization_id = p_org and j.status = 'active')
         or (m.job_org_id <> p_org and not v_restricted and app.job_partner_visible(j)))
  on conflict (organization_id, match_id) do update set seen_at = coalesce(t.seen_at, now());
end $$;

-- BR-2 / AC-5: the job side's anonymized partner count never includes internal matches.
create or replace function public.get_job_match_summary(p_job uuid)
returns table(strong_count integer, potential_count integer, last_refreshed_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_org uuid;
begin
  select organization_id into v_org from public.jobs where id = p_job;
  if v_org is null or not app.is_member(v_org) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if app.org_partner_restriction(v_org) is not null then  -- N10 (BR-12.5)
    return query select 0, 0, null::timestamptz;
    return;
  end if;
  return query
  select
    count(*) filter (where m.band = 'strong')::int,
    count(*) filter (where m.band = 'potential')::int,
    max(m.refreshed_at)
  from public.matches m
  join public.candidates c on c.id = m.candidate_id
  where m.job_id = p_job and m.expired_at is null and c.status = 'active_for_matching'
    and m.candidate_org_id <> v_org  -- internal-matching BR-2
    and app.org_partner_restriction(m.candidate_org_id) is null;  -- N10
end $$;

-- BR-6: scope filter + is_internal. Signature changes (new param + column), so drop and recreate.
drop function if exists public.get_opportunities(uuid, uuid, uuid);

create function public.get_opportunities(
  p_org uuid, p_candidate uuid default null, p_match uuid default null, p_scope text default 'all')
 RETURNS TABLE(match_id uuid, candidate_id uuid, candidate_name text, candidate_headline text, job_id uuid, job_title text, job_org_name text, client_label text, seniority public.seniority_level, work_arrangement public.work_arrangement, contract_type public.contract_type, location text, description text, required_skills text[], preferred_skills text[], salary_min bigint, salary_max bigint, salary_currency character, terms_version_id uuid, terms_version_no integer, terms_published_at timestamp with time zone, terms_updated_at timestamp with time zone, fee_basis public.fee_basis, rate_bps integer, flat_fee_minor bigint, min_fee_minor bigint, fee_currency character, search_type public.search_type, guarantee_days integer, guarantee_remedy public.guarantee_remedy, payment_terms_days integer, ownership_months integer, rule_name text, rule_version integer, sourcing_bps integer, job_owner_bps integer, platform_bps integer, estimated_fee_minor bigint, estimated_share_minor bigint, score smallint, band public.match_band, reasons jsonb, gaps jsonb, blockers jsonb, model_version text, refreshed_at timestamp with time zone, matched_at timestamp with time zone, job_posted_at timestamp with time zone, referral_id uuid, referral_status text, triage_state text, dismiss_reason text, is_new boolean, internal boolean, is_internal boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $$
declare
  v_rule public.commission_rules;
  v_partners boolean;
  v_mine boolean;
begin
  if not app.is_member(p_org) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_scope is null or p_scope not in ('all', 'partners', 'mine') then
    raise exception 'invalid_scope' using errcode = '22023';
  end if;
  v_mine := p_scope in ('all', 'mine');
  -- N10 (BR-12.5): a restricted org gets no partner opportunities (matches stay stored, hidden). Its own
  -- internal matches stay visible (internal-matching BR-6).
  v_partners := p_scope in ('all', 'partners') and app.org_partner_restriction(p_org) is null;
  if not v_partners and not v_mine then return; end if;
  -- N2: T10 is the current default rule (BR-2).
  select * into v_rule from public.commission_rules cr where cr.is_default and cr.retired_at is null order by cr.version desc limit 1;
  return query
  -- Visibility depends only on the job: evaluate it once per distinct matched job, not once per match.
  with visible_jobs as materialized (
    select jj.*, (jj.organization_id = p_org) as own
      from public.jobs jj
     where jj.id in (select mm.job_id from public.matches mm
                      where mm.candidate_org_id = p_org and mm.expired_at is null)
       and ((v_mine and jj.organization_id = p_org and jj.status = 'active')
            or (v_partners and jj.organization_id <> p_org and app.job_partner_visible(jj)))  -- N2: BR-3
  )
  select
    m.id, c.id, c.full_name, c.headline,
    j.id, j.title, o.name,
    case when j.own then coalesce(j.client_name, 'Confidential client')
         when j.client_confidential or j.client_name is null then 'Confidential client' else j.client_name end,
    j.seniority, j.work_arrangement, j.contract_type,
    case when j.own or j.share_location then nullif(concat_ws(', ', j.location_city, j.location_region, j.location_country), '') end,
    case when j.own or j.share_description then j.description end,
    j.required_skills, j.preferred_skills,
    case when j.own or j.share_salary then j.salary_min end,
    case when j.own or j.share_salary then j.salary_max end,
    case when j.own or j.share_salary then j.salary_currency end,
    -- N2: the current terms version (BR-8) and the "terms updated" line (BR-33). Null on internal rows.
    v.id, v.version_no, v.created_at,
    case when v.version_no > 1 and v.created_at > now() - interval '30 days' then v.created_at end,
    v.fee_basis, v.rate_bps, v.flat_fee_minor, v.min_fee_minor, v.currency, v.search_type,
    v.guarantee_days::integer, v.guarantee_remedy, v.payment_terms_days::integer, v.ownership_months::integer,
    case when not j.own then v_rule.name end, case when not j.own then v_rule.version end,
    case when not j.own then v_rule.sourcing_bps end, case when not j.own then v_rule.job_owner_bps end,
    case when not j.own then v_rule.platform_bps end,
    -- N2: estimate gated by share_salary on % bases (BR-9); share = the sourcing part of the split.
    est.fee,
    case when est.fee is not null and v_rule.id is not null and not rel.internal
         then app.estimate_share_safe(est.fee, v_rule.sourcing_bps, v_rule.job_owner_bps, v_rule.platform_bps) end,  -- N2 QA-N2-07
    m.score, m.band, m.reasons, m.gaps, m.blockers, m.model_version, m.refreshed_at,
    m.created_at, j.created_at,
    r.id, r.status::text,
    t.state, t.dismiss_reason, (t.seen_at is null),
    rel.internal,
    j.own
  from public.matches m
  join public.candidates c on c.id = m.candidate_id
  join visible_jobs j on j.id = m.job_id
  join public.organizations o on o.id = j.organization_id
  cross join lateral (select (not j.own and app.orgs_share_member(p_org, j.organization_id)) as internal) rel
  left join lateral (select x.* from app.current_job_terms(j.id) x where not j.own) v on true
  cross join lateral (select case when not j.own then
                        app.terms_estimate(v.fee_basis, v.rate_bps, v.flat_fee_minor, v.min_fee_minor,
                                           j.share_salary, j.salary_min, j.salary_max) end as fee) est
  left join public.match_triage t on t.match_id = m.id and t.organization_id = p_org
  left join lateral (
    select rl.referral_id as id, rf.status
    from public.referral_candidate_links rl
    join public.referrals rf on rf.id = rl.referral_id
    where not j.own and rl.candidate_id = c.id and rf.job_id = j.id
    order by rf.created_at desc limit 1
  ) r on true
  where m.candidate_org_id = p_org
    and c.organization_id = p_org
    and (c.owner_id = auth.uid() or app.sees_all(p_org))
    and m.expired_at is null
    and c.status = 'active_for_matching'
    and (p_candidate is null or c.id = p_candidate)
    and (p_match is null or m.id = p_match)
  order by m.score desc, m.refreshed_at desc;
end $$;

revoke execute on function public.get_opportunities(uuid, uuid, uuid, text) from public, anon;
grant execute on function public.get_opportunities(uuid, uuid, uuid, text) to authenticated;

-- BR-7: internal matching candidates for one of the caller's own jobs (job page). Membership-checked; the
-- candidate list follows the recruiter record scope (app.can_access_candidate). Not-eligible pairs excluded.
create or replace function public.get_job_internal_matches(p_job uuid)
returns table(match_id uuid, candidate_id uuid, candidate_name text, candidate_headline text,
              band public.match_band, score smallint, refreshed_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_job public.jobs;
begin
  select * into v_job from public.jobs where id = p_job;
  if v_job.id is null or not app.is_member(v_job.organization_id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if v_job.status <> 'active' then return; end if;
  return query
  select m.id, c.id, c.full_name, c.headline, m.band, m.score, m.refreshed_at
    from public.matches m
    join public.candidates c on c.id = m.candidate_id
   where m.job_id = p_job
     and m.candidate_org_id = v_job.organization_id
     and m.job_org_id = v_job.organization_id
     and c.organization_id = v_job.organization_id
     and m.expired_at is null
     and m.band <> 'not_eligible'
     and c.status = 'active_for_matching'
     and app.can_access_candidate(c.id)
   order by m.score desc, m.refreshed_at desc
   limit 100;
end $$;

revoke execute on function public.get_job_internal_matches(uuid) from public, anon;
grant execute on function public.get_job_internal_matches(uuid) to authenticated;
