-- get_opportunities hit the 8s statement timeout for orgs with many stored matches: app.job_partner_visible(j)
-- (~0.2 ms) ran once per match instead of once per job. Same body as live (20261116001300 and later), with
-- visibility computed once per distinct matched job in a materialized CTE. Results are unchanged.

create or replace function public.get_opportunities(p_org uuid, p_candidate uuid DEFAULT NULL::uuid, p_match uuid DEFAULT NULL::uuid)
 RETURNS TABLE(match_id uuid, candidate_id uuid, candidate_name text, candidate_headline text, job_id uuid, job_title text, job_org_name text, client_label text, seniority seniority_level, work_arrangement work_arrangement, contract_type contract_type, location text, description text, required_skills text[], preferred_skills text[], salary_min bigint, salary_max bigint, salary_currency character, terms_version_id uuid, terms_version_no integer, terms_published_at timestamp with time zone, terms_updated_at timestamp with time zone, fee_basis fee_basis, rate_bps integer, flat_fee_minor bigint, min_fee_minor bigint, fee_currency character, search_type search_type, guarantee_days integer, guarantee_remedy guarantee_remedy, payment_terms_days integer, ownership_months integer, rule_name text, rule_version integer, sourcing_bps integer, job_owner_bps integer, platform_bps integer, estimated_fee_minor bigint, estimated_share_minor bigint, score smallint, band match_band, reasons jsonb, gaps jsonb, blockers jsonb, model_version text, refreshed_at timestamp with time zone, matched_at timestamp with time zone, job_posted_at timestamp with time zone, referral_id uuid, referral_status text, triage_state text, dismiss_reason text, is_new boolean, internal boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $$
declare
  v_rule public.commission_rules;
begin
  if not app.is_member(p_org) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  -- N10 (BR-12.5): a restricted org gets no partner opportunities (matches stay stored, hidden).
  if app.org_partner_restriction(p_org) is not null then return; end if;
  -- N2: T10 is the current default rule (BR-2).
  select * into v_rule from public.commission_rules cr where cr.is_default and cr.retired_at is null order by cr.version desc limit 1;
  return query
  -- Visibility depends only on the job: evaluate it once per distinct matched job, not once per match
  -- (a few candidates × thousands of network jobs hit the statement timeout).
  with visible_jobs as materialized (
    select jj.*
      from public.jobs jj
     where jj.id in (select mm.job_id from public.matches mm
                      where mm.candidate_org_id = p_org and mm.expired_at is null)
       and app.job_partner_visible(jj)  -- N2: BR-3 (replaces active ∧ open ∧ org not suspended)
  )
  select
    m.id, c.id, c.full_name, c.headline,
    j.id, j.title, o.name,
    case when j.client_confidential or j.client_name is null then 'Confidential client' else j.client_name end,
    j.seniority, j.work_arrangement, j.contract_type,
    case when j.share_location then nullif(concat_ws(', ', j.location_city, j.location_region, j.location_country), '') end,
    case when j.share_description then j.description end,
    j.required_skills, j.preferred_skills,
    case when j.share_salary then j.salary_min end,
    case when j.share_salary then j.salary_max end,
    case when j.share_salary then j.salary_currency end,
    -- N2: the current terms version (BR-8) and the "terms updated" line (BR-33).
    v.id, v.version_no, v.created_at,
    case when v.version_no > 1 and v.created_at > now() - interval '30 days' then v.created_at end,
    v.fee_basis, v.rate_bps, v.flat_fee_minor, v.min_fee_minor, v.currency, v.search_type,
    v.guarantee_days::integer, v.guarantee_remedy, v.payment_terms_days::integer, v.ownership_months::integer,
    v_rule.name, v_rule.version, v_rule.sourcing_bps, v_rule.job_owner_bps, v_rule.platform_bps,
    -- N2: estimate gated by share_salary on % bases (BR-9); share = the sourcing part of the split.
    est.fee,
    case when est.fee is not null and v_rule.id is not null and not rel.internal
         then app.estimate_share_safe(est.fee, v_rule.sourcing_bps, v_rule.job_owner_bps, v_rule.platform_bps) end,  -- N2 QA-N2-07
    m.score, m.band, m.reasons, m.gaps, m.blockers, m.model_version, m.refreshed_at,
    m.created_at, j.created_at,
    r.id, r.status::text,
    t.state, t.dismiss_reason, (t.seen_at is null),
    rel.internal
  from public.matches m
  join public.candidates c on c.id = m.candidate_id
  join visible_jobs j on j.id = m.job_id
  join public.organizations o on o.id = j.organization_id
  cross join lateral (select app.orgs_share_member(p_org, j.organization_id) as internal) rel
  cross join lateral (select x.* from app.current_job_terms(j.id) x) v
  cross join lateral (select app.terms_estimate(v.fee_basis, v.rate_bps, v.flat_fee_minor, v.min_fee_minor,
                                                j.share_salary, j.salary_min, j.salary_max) as fee) est
  left join public.match_triage t on t.match_id = m.id and t.organization_id = p_org
  left join lateral (
    select rl.referral_id as id, rf.status
    from public.referral_candidate_links rl
    join public.referrals rf on rf.id = rl.referral_id
    where rl.candidate_id = c.id and rf.job_id = j.id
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
