-- partner-ratings: get_opportunities also returns job_org_id, so match cards can show the partner's reputation.
-- Copied from 20261215002000 (live version); only the trailing job_org_id column is new.

drop function public.get_opportunities(uuid, uuid, uuid, text);

create function public.get_opportunities(
  p_org uuid, p_candidate uuid default null, p_match uuid default null, p_scope text default 'all')
returns table(match_id uuid, candidate_id uuid, candidate_name text, candidate_headline text, job_id uuid, job_title text,
  job_org_name text, client_label text, seniority public.seniority_level, work_arrangement public.work_arrangement,
  contract_type public.contract_type, location text, description text, required_skills text[], preferred_skills text[],
  salary_min bigint, salary_max bigint, salary_currency character,
  referral_fee_minor bigint, referral_fee_currency character, referral_fee_terms text, referral_fee_version integer,
  referral_fee_updated_at timestamp with time zone,
  score smallint, band public.match_band, reasons jsonb, gaps jsonb, blockers jsonb, model_version text,
  refreshed_at timestamp with time zone, matched_at timestamp with time zone, job_posted_at timestamp with time zone,
  referral_id uuid, referral_status text, triage_state text, dismiss_reason text, is_new boolean, internal boolean,
  is_internal boolean, job_org_id uuid)
language plpgsql stable security definer set search_path = '' as $$
declare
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
  -- N10 (BR-12.5): a restricted org gets no partner opportunities; its own internal matches stay visible.
  v_partners := p_scope in ('all', 'partners') and app.org_partner_restriction(p_org) is null;
  if not v_partners and not v_mine then return; end if;
  return query
  with visible_jobs as materialized (
    select jj.*, (jj.organization_id = p_org) as own
      from public.jobs jj
     where jj.id in (select mm.job_id from public.matches mm
                      where mm.candidate_org_id = p_org and mm.expired_at is null)
       and ((v_mine and jj.organization_id = p_org and jj.status = 'active')
            or (v_partners and jj.organization_id <> p_org and app.job_partner_visible(jj)))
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
    -- BR-7: the fee the hiring side pays for a hire from a partner referral. "Updated" only after a change.
    case when not j.own then j.referral_fee_minor end,
    case when not j.own then j.referral_fee_currency end,
    case when not j.own then j.referral_fee_terms end,
    case when not j.own then j.referral_fee_version end,
    case when not j.own and j.referral_fee_version > 1 then j.referral_fee_updated_at end,
    m.score, m.band, m.reasons, m.gaps, m.blockers, m.model_version, m.refreshed_at,
    m.created_at, j.created_at,
    r.id, r.status::text,
    t.state, t.dismiss_reason, (t.seen_at is null),
    rel.internal,
    j.own,
    j.organization_id
  from public.matches m
  join public.candidates c on c.id = m.candidate_id
  join visible_jobs j on j.id = m.job_id
  join public.organizations o on o.id = j.organization_id
  cross join lateral (select (not j.own and app.orgs_share_member(p_org, j.organization_id)) as internal) rel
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
