-- referral-fee-pivot (docs/specs/referral-fee-pivot/brief.md): the platform takes no commission.
--
--   BR-2  jobs.referral_fee_minor / referral_fee_currency / referral_fee_terms replace the N2 terms card.
--         save_job_referral_fee is the only path that sets them or opens a job (app.job_terms_rpc guard kept).
--         app.job_partner_open requires a referral fee instead of a terms version.
--   BR-3  Both submit RPCs take p_fee_version + p_fee_accepted and freeze the fee on the referral (immutable).
--         A fee changed since the sender saw it → outcome `fee_changed` (before the N1 gate).
--         Changing the fee notifies source orgs with live referrals on the job.
--   BR-4  No collaboration agreement: transitions no longer require or create one.
--   BR-5  mark_referral_hired (hiring side) and report_referral_hire (sourcing side), columns on referrals.
--   BR-6  Fixed 6-month ownership / look-back window.
--   BR-7  get_opportunities returns the referral fee instead of terms, split and estimated share.
--   BR-1  Commission, agreement, invoice/payment evidence, fee notice, amendment and N3 hire-report RPCs are
--         revoked from every client role (tables are dropped in a later cleanup migration).

-- ---------------------------------------------------------------------------
-- 1. Columns
-- ---------------------------------------------------------------------------
alter table public.jobs
  add column referral_fee_minor bigint,
  add column referral_fee_currency char(3),
  add column referral_fee_terms text,
  add column referral_fee_version integer not null default 0,
  add column referral_fee_updated_at timestamptz,
  add constraint jobs_referral_fee_amount check (referral_fee_minor is null or referral_fee_minor between 1 and 1000000000000),
  add constraint jobs_referral_fee_currency check (referral_fee_currency is null or referral_fee_currency in ('CAD', 'USD', 'EUR', 'GBP', 'BRL')),
  add constraint jobs_referral_fee_pair check ((referral_fee_minor is null) = (referral_fee_currency is null)),
  add constraint jobs_referral_fee_terms check (referral_fee_terms is null or char_length(referral_fee_terms) between 1 and 500);

alter table public.referrals
  add column referral_fee_minor bigint,
  add column referral_fee_currency char(3),
  add column referral_fee_terms text,
  add column hired_at timestamptz,
  add column hired_by uuid references auth.users (id) on delete set null,
  add column hired_start_date date,
  add column hired_note text,
  add column hire_reported_at timestamptz,
  add column hire_reported_by uuid references auth.users (id) on delete set null,
  add column hire_reported_date date,
  add column hire_reported_note text,
  add constraint referrals_fee_amount check (referral_fee_minor is null or referral_fee_minor between 1 and 1000000000000),
  add constraint referrals_fee_currency check (referral_fee_currency is null or referral_fee_currency ~ '^[A-Z]{3}$'),
  add constraint referrals_fee_pair check ((referral_fee_minor is null) = (referral_fee_currency is null)),
  add constraint referrals_fee_terms check (referral_fee_terms is null or char_length(referral_fee_terms) <= 500),
  add constraint referrals_hired_note check (hired_note is null or char_length(hired_note) <= 2000),
  add constraint referrals_hire_reported_note check (hire_reported_note is null or char_length(hire_reported_note) between 1 and 2000);

-- Backfill (test data only): a job's current terms become its referral fee when they give an amount (flat, or
-- the N2 estimate); a referral's frozen estimate becomes its frozen fee. Nothing is invented otherwise.
update public.jobs j
   set referral_fee_minor = e.fee, referral_fee_currency = e.currency, referral_fee_version = 1, referral_fee_updated_at = now()
  from (
    select jj.id, v.currency,
           app.terms_estimate(v.fee_basis, v.rate_bps, v.flat_fee_minor, v.min_fee_minor, true, jj.salary_min, jj.salary_max) as fee
      from public.jobs jj cross join lateral app.current_job_terms(jj.id) v
     where v.id is not null and v.currency in ('CAD', 'USD', 'EUR', 'GBP', 'BRL')
  ) e
 where e.id = j.id and e.fee between 1 and 1000000000000;

update public.referrals r
   set referral_fee_minor = r.fee_estimate_minor, referral_fee_currency = v.currency
  from public.job_terms_versions v
 where v.id = r.terms_version_id and r.fee_estimate_minor is not null and r.fee_estimate_minor <= 1000000000000;

-- Open jobs that ended up without a fee are closed (they were hidden from partners anyway).
update public.jobs set accepts_external_referrals = false where accepts_external_referrals and referral_fee_minor is null;

-- ---------------------------------------------------------------------------
-- 2. Guards
-- ---------------------------------------------------------------------------
-- The job's fee changes only through save_job_referral_fee (same flag as the referral-open guard).
create or replace function app.guard_job_referral_fee() returns trigger
language plpgsql set search_path = '' as $$
begin
  if coalesce(current_setting('app.job_terms_rpc', true), '') = 'on' then return new; end if;
  if tg_op = 'INSERT' then
    if new.referral_fee_minor is not null or new.referral_fee_currency is not null or new.referral_fee_terms is not null
       or new.referral_fee_version <> 0 or new.referral_fee_updated_at is not null then
      raise exception 'referral_fee_rpc_only' using errcode = 'P0001';
    end if;
  elsif (new.referral_fee_minor, new.referral_fee_currency, new.referral_fee_terms, new.referral_fee_version, new.referral_fee_updated_at)
        is distinct from
        (old.referral_fee_minor, old.referral_fee_currency, old.referral_fee_terms, old.referral_fee_version, old.referral_fee_updated_at) then
    raise exception 'referral_fee_rpc_only' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke execute on function app.guard_job_referral_fee() from public, anon, authenticated;
create trigger jobs_referral_fee_guard before insert or update of referral_fee_minor, referral_fee_currency, referral_fee_terms,
  referral_fee_version, referral_fee_updated_at on public.jobs
  for each row execute function app.guard_job_referral_fee();

-- BR-3: the fee a referral was sent under is set once, at insert, and never changes.
create or replace function app.guard_referral_fee() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (new.referral_fee_minor, new.referral_fee_currency, new.referral_fee_terms)
     is distinct from (old.referral_fee_minor, old.referral_fee_currency, old.referral_fee_terms) then
    raise exception 'referral fee is immutable' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke execute on function app.guard_referral_fee() from public, anon, authenticated;
create trigger referrals_guard_fee before update of referral_fee_minor, referral_fee_currency, referral_fee_terms on public.referrals
  for each row execute function app.guard_referral_fee();

-- ---------------------------------------------------------------------------
-- 3. Partner visibility (BR-2): a referral fee replaces the terms version
-- ---------------------------------------------------------------------------
create or replace function app.job_partner_open(j public.jobs) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(
    j.status = 'active'
    and j.accepts_external_referrals
    and j.contract_type = 'permanent'
    and j.referral_fee_minor is not null and j.referral_fee_currency is not null,
    false);
$$;

create or replace function app.job_hidden_reason(j public.jobs) returns text
language sql stable security definer set search_path = '' as $$
  select case
    when app.job_partner_visible(j) then null
    when app.org_partner_restriction(j.organization_id) in ('terminated', 'suspended') then 'org_suspended'
    when app.org_partner_restriction(j.organization_id) = 'network_hold' then 'network_hold'
    when app.org_partner_restriction(j.organization_id) = 'rules_not_accepted' then 'rules_not_accepted'
    when not j.accepts_external_referrals then 'not_open'
    when j.referral_fee_minor is null then 'no_fee'
    when j.contract_type <> 'permanent' then 'not_permanent'
    when app.client_key(j.client_name) is null then 'no_client_name'
    else 'not_active'
  end;
$$;

-- ---------------------------------------------------------------------------
-- 4. Saving the fee and opening / closing (BR-2, BR-3)
-- ---------------------------------------------------------------------------
create function public.save_job_referral_fee(
  p_job uuid,
  p_open boolean,
  p_fee_minor bigint default null,   -- null (with currency and terms null): close only, the stored fee is kept
  p_currency text default null,      -- CAD | USD | EUR | GBP | BRL
  p_terms text default null          -- optional conditions, ≤ 500 characters
) returns table (fee_version integer, changed boolean, notified_orgs integer)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  j public.jobs;
  v_currency text := upper(btrim(coalesce(p_currency, '')));
  v_terms text := nullif(btrim(coalesce(p_terms, '')), '');
  v_changed boolean := false;
  v_notified integer := 0;
  v_org_name text;
  s record;
begin
  if auth.uid() is null then raise exception 'unauthenticated' using errcode = '28000'; end if;
  perform app.enforce_rate_limit('job.referral_fee', 60, 3600);
  select * into j from public.jobs where id = p_job for update;
  -- Edit rights on the job: its owner or a manager. Anything else looks like a missing job.
  if not found or not app.can_manage_job(j.id) then raise exception 'not_found' using errcode = 'P0002'; end if;

  if p_fee_minor is null and v_currency = '' and v_terms is null then
    if coalesce(p_open, false) then raise exception 'referral_fee_required' using errcode = '22023'; end if;
    if j.accepts_external_referrals then
      update public.jobs set accepts_external_referrals = false where id = j.id;
    end if;
    return query select j.referral_fee_version, false, 0;
    return;
  end if;

  if p_fee_minor is null or p_fee_minor < 1 or p_fee_minor > 1000000000000
     or v_currency not in ('CAD', 'USD', 'EUR', 'GBP', 'BRL')
     or char_length(coalesce(v_terms, '')) > 500 then
    raise exception 'referral_fee_invalid' using errcode = '22023';
  end if;

  if (j.referral_fee_minor, j.referral_fee_currency::text, j.referral_fee_terms) is distinct from (p_fee_minor, v_currency, v_terms) then
    perform set_config('app.job_terms_rpc', 'on', true);
    update public.jobs
       set referral_fee_minor = p_fee_minor, referral_fee_currency = v_currency, referral_fee_terms = v_terms,
           referral_fee_version = referral_fee_version + 1, referral_fee_updated_at = now()
     where id = j.id;
    perform set_config('app.job_terms_rpc', '', true);
    v_changed := true;
  end if;

  if coalesce(p_open, false) then
    -- Permanent roles only, whatever the job's status. Client name and Network Rules are re-checked by triggers.
    if j.contract_type <> 'permanent' then raise exception 'referrals_require_permanent' using errcode = '22023'; end if;
    if not j.accepts_external_referrals then
      perform set_config('app.job_terms_rpc', 'on', true);
      update public.jobs set accepts_external_referrals = true where id = j.id;
      perform set_config('app.job_terms_rpc', '', true);
    end if;
  elsif j.accepts_external_referrals then
    update public.jobs set accepts_external_referrals = false where id = j.id;
  end if;

  -- BR-3: a change after the first fee notifies source orgs with a live referral on the job.
  if v_changed and j.referral_fee_minor is not null then
    select o.name into v_org_name from public.organizations o where o.id = j.organization_id;
    for s in
      select r.source_org_id as org, array_agg(r.id) as refs
        from public.referrals r
       where r.job_id = j.id
         and r.status in ('awaiting_candidate', 'submitted', 'under_review', 'info_requested', 'accepted', 'interviewing', 'offer')
       group by r.source_org_id
    loop
      perform app.notify_submitters_or_fallback(s.org, s.refs, 'job.referral_fee_changed', 'Referral fee updated',
        coalesce(v_org_name, 'The hiring recruiter') || ' updated the referral fee for ' || j.title
          || '. Your referrals keep the fee they were sent under.');
      v_notified := v_notified + 1;
    end loop;
  end if;

  return query select (select x.referral_fee_version from public.jobs x where x.id = j.id), v_changed, v_notified;
end $$;
revoke execute on function public.save_job_referral_fee(uuid, boolean, bigint, text, text) from public, anon;
grant execute on function public.save_job_referral_fee(uuid, boolean, bigint, text, text) to authenticated;

-- Owner view of the partner gate per job: visible or the owner-only reason, the fee and the live referral count.
create function public.get_jobs_referral_fee_state(p_org uuid, p_job uuid default null)
returns table (
  job_id uuid,
  partner_visible boolean,
  hidden_reason text,
  referral_fee_minor bigint,
  referral_fee_currency char(3),
  referral_fee_terms text,
  referral_fee_version integer,
  referral_fee_updated_at timestamptz,
  referral_count integer
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not app.is_member(p_org) then raise exception 'forbidden' using errcode = '42501'; end if;
  return query
    select j.id, app.job_partner_visible(j), app.job_hidden_reason(j),
           j.referral_fee_minor, j.referral_fee_currency, j.referral_fee_terms, j.referral_fee_version, j.referral_fee_updated_at,
           (select count(*)::integer from public.referrals r where r.job_id = j.id and not app.hidden_from_target(r.status))
      from public.jobs j
     where j.organization_id = p_org and (p_job is null or j.id = p_job)
     order by j.updated_at desc;
end $$;
revoke execute on function public.get_jobs_referral_fee_state(uuid, uuid) from public, anon;
grant execute on function public.get_jobs_referral_fee_state(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. No agreement (BR-4)
-- ---------------------------------------------------------------------------
update public.referral_transitions set requires_active_agreement = false where requires_active_agreement;

-- ---------------------------------------------------------------------------
-- 6. Hire (BR-5)
-- ---------------------------------------------------------------------------
-- The hiring side marks the referral hired from any in-progress status (offer included). No placement, no fee.
-- Allowed for the job's owner / managers and the referral's pipeline owner (or anyone on the hiring side when
-- the pipeline has no owner). Returns the new referral version.
create function public.mark_referral_hired(
  p_referral uuid, p_expected_version integer, p_start_date date, p_note text default null, p_acting_org uuid default null
) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  r public.referrals;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  v_today date := (now() at time zone 'America/Toronto')::date;
  v_floor date;
  v_owner uuid;
  v_org text;
begin
  if auth.uid() is null then raise exception 'unauthenticated' using errcode = '28000'; end if;
  select * into r from public.referrals where id = p_referral for update;
  if not found or app.acting_side(r.id, coalesce(p_acting_org, r.target_org_id)) is distinct from 'target' then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  perform app.enforce_rate_limit('hire.record', 30, 3600);
  if r.version <> p_expected_version then raise exception 'stale_version' using errcode = 'P0001'; end if;
  if not app.referral_in_progress(r.status) or r.delivered_at is null then
    raise exception 'hire_not_eligible' using errcode = 'P0001';
  end if;
  v_owner := app.pipeline_owner(r.id);
  if not (app.can_manage_job(r.job_id) or v_owner is null or v_owner = auth.uid()) then
    raise exception 'not_pipeline_owner' using errcode = '42501';
  end if;
  v_floor := ((r.delivered_at at time zone 'America/Toronto')::date - interval '1 year')::date;
  if p_start_date is null or p_start_date < v_floor or p_start_date > v_today + 548 then
    raise exception 'hire_dates_invalid' using errcode = '22023';
  end if;
  if char_length(coalesce(v_note, '')) > 2000 then raise exception 'note_too_long' using errcode = '22023'; end if;

  perform set_config('app.hire_record_rpc', 'on', true);
  update public.referrals
     set status = 'hired', version = version + 1,
         hired_at = now(), hired_by = auth.uid(), hired_start_date = p_start_date, hired_note = v_note
   where id = r.id;
  perform set_config('app.hire_record_rpc', '', true);
  insert into public.referral_status_events (referral_id, from_status, to_status, actor_id, actor_side, reason)
  values (r.id, r.status, 'hired', auth.uid(), 'target', coalesce(left(v_note, 2000), 'Marked hired'));

  select o.name into v_org from public.organizations o where o.id = r.target_org_id;
  perform app.notify_org(r.source_org_id, 'referral.hired', 'Your candidate was hired',
    coalesce(v_org, 'The hiring recruiter') || ' marked ' || r.candidate_label || ' as hired for ' || r.job_title_snapshot || '.',
    '/referrals/' || r.id);
  perform app.audit(r.target_org_id, 'referral.hired', 'referral', r.id, jsonb_build_object('from', r.status));
  perform app.audit(r.source_org_id, 'referral.hired', 'referral', r.id, jsonb_build_object('from', r.status));
  return r.version + 1;
end $$;
revoke execute on function public.mark_referral_hired(uuid, integer, date, text, uuid) from public, anon;
grant execute on function public.mark_referral_hired(uuid, integer, date, text, uuid) to authenticated;

-- The sourcing side reports a hire the hiring side didn't record (once per referral). A signal only: it notifies the
-- hiring side and is shown on the referral; no status change, no admin queue, no deadline.
create function public.report_referral_hire(
  p_referral uuid, p_note text, p_hire_date date default null, p_acting_org uuid default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  r public.referrals;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  v_today date := (now() at time zone 'America/Toronto')::date;
  v_floor date;
  v_org text;
begin
  if auth.uid() is null then raise exception 'unauthenticated' using errcode = '28000'; end if;
  select * into r from public.referrals where id = p_referral for update;
  if not found or app.acting_side(r.id, coalesce(p_acting_org, r.source_org_id)) is distinct from 'source' then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  perform app.enforce_rate_limit('hire.report', 10, 3600);
  if r.status = 'hired' or app.hidden_from_target(r.status) or r.delivered_at is null then
    raise exception 'hire_report_not_allowed' using errcode = 'P0001';
  end if;
  if r.hire_reported_at is not null then raise exception 'hire_already_reported' using errcode = 'P0001'; end if;
  if v_note is null or char_length(v_note) > 2000 then raise exception 'note_required' using errcode = '22023'; end if;
  v_floor := ((r.delivered_at at time zone 'America/Toronto')::date - interval '1 year')::date;
  if p_hire_date is not null and (p_hire_date < v_floor or p_hire_date > v_today + 548) then
    raise exception 'hire_dates_invalid' using errcode = '22023';
  end if;

  update public.referrals
     set hire_reported_at = now(), hire_reported_by = auth.uid(), hire_reported_date = p_hire_date, hire_reported_note = v_note
   where id = r.id;

  select o.name into v_org from public.organizations o where o.id = r.source_org_id;
  perform app.notify_org(r.target_org_id, 'referral.hire_reported', 'Hire reported by sourcing recruiter',
    coalesce(v_org, 'The sourcing recruiter') || ' reports that ' || r.candidate_label || ' was hired for ' || r.job_title_snapshot || '.',
    '/referrals/' || r.id);
  perform app.audit(r.source_org_id, 'referral.hire_reported', 'referral', r.id, '{}');
  perform app.audit(r.target_org_id, 'referral.hire_reported', 'referral', r.id, '{}');
end $$;
revoke execute on function public.report_referral_hire(uuid, text, date, uuid) from public, anon;
grant execute on function public.report_referral_hire(uuid, text, date, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 7. Live bodies with the pivot edits (generated from the live definitions; edits assert-applied once)
-- ---------------------------------------------------------------------------
drop function public.submit_referral(uuid, uuid, text[], uuid[], uuid, text, uuid, text, boolean, jsonb);
drop function public.submit_referral_for_candidate(uuid, uuid, text[], uuid[], text, uuid, text, integer, boolean);

-- app.deliver_referral (live: 20261116000300): ownership = delivery + 6 months (BR-6).
create or replace function app.deliver_referral(
  p_referral uuid, p_consent uuid, p_fields text[], p_document_ids uuid[], p_note text, p_author uuid,
  p_skip_unavailable_documents boolean default false
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  r public.referrals;
  v_candidate uuid;
  v_doc public.candidate_documents;
  v_doc_id uuid;
  v_granted integer := 0;
  v_months integer;  -- N2
begin
  select * into r from public.referrals where id = p_referral;
  select candidate_id into v_candidate from public.referral_candidate_links where referral_id = p_referral;

  update public.referral_candidate_links set consent_id = p_consent where referral_id = p_referral;
  -- N2 (BR-18/BR-19): the only place the ownership date is set. Effective terms' T9 (an amendment made
  -- before delivery counts, BR-35), or 12 months for a referral without a snapshot.
  v_months := 6;  -- referral-fee-pivot BR-6: fixed platform window
  update public.referrals
     set candidate_label = app.referral_label(v_candidate, p_fields),
         delivered_at = now(),
         claim_deadline_at = app.add_business_days(now(), 5),
         ownership_protected_until = app.add_months_et(now(), v_months)  -- N2
   where id = p_referral;

  update app.referral_presentations
     set client_key = (select k.client_key from app.job_client_keys k where k.job_id = r.job_id)
   where referral_id = p_referral;
  perform app.write_fingerprints(p_referral, v_candidate);

  insert into public.referral_shared_profiles (referral_id, disclosed_fields, snapshot)
  values (p_referral, p_fields, app.build_shared_snapshot(v_candidate, p_fields));

  foreach v_doc_id in array coalesce(p_document_ids, '{}') loop
    select * into v_doc from public.candidate_documents
     where id = v_doc_id and candidate_id = v_candidate and deleted_at is null and scan_status = 'clean';
    if not found then
      if p_skip_unavailable_documents then continue; end if;
      raise exception 'document_not_shareable' using errcode = 'P0001';
    end if;
    with g as (
      insert into public.referral_document_grants (referral_id, file_name, mime_type, size_bytes)
      values (p_referral, v_doc.file_name, v_doc.mime_type, v_doc.size_bytes) returning id
    )
    insert into public.referral_document_sources (grant_id, candidate_document_id, organization_id)
    select g.id, v_doc.id, r.source_org_id from g;
    v_granted := v_granted + 1;
  end loop;
  if v_granted > 0 then
    perform app.enqueue('referral.copy_documents', p_referral::text, jsonb_build_object('referral_id', p_referral));
  end if;

  if p_note is not null and btrim(p_note) <> '' then
    insert into public.referral_messages (referral_id, author_id, author_side, body)
    values (p_referral, p_author, 'source', left(p_note, 4000));
  end if;

  perform app.notify_org(r.target_org_id, 'referral.received', 'New candidate submission',
    'A partner recruiter submitted a candidate for ' || r.job_title_snapshot, '/referrals/' || p_referral);
  perform app.audit(r.target_org_id, 'referral.received', 'referral', p_referral, '{}');
end $$;

-- public.file_prior_presentation_claim (live: 20261116000300): fixed 6-month look-back (BR-6).
create or replace function public.file_prior_presentation_claim(
  p_referral uuid,
  p_expected_version integer,
  p_evidence_kind text,
  p_file_ids uuid[],
  p_evidence_referral uuid default null,
  p_prior_process_date date default null,
  p_attested boolean default false,
  p_note text default null,
  p_acting_org uuid default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  r public.referrals;
  v_block text;
  v_delivered date;
  v_date date;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  v_claim uuid;
  v_deadline timestamptz;
  v_files integer;
  v_months integer;  -- N2
begin
  if auth.uid() is null then raise exception 'unauthenticated' using errcode = '28000'; end if;
  -- Same bucket as the Server Action used to consume (B-1): direct PostgREST calls are limited
  -- too, and the limit is checked before anything else runs (AC-18).
  perform app.enforce_rate_limit('referral.claim', 10, 3600);
  r := app.target_referral(p_referral, p_acting_org, true);
  if r.version <> p_expected_version then raise exception 'stale_version' using errcode = 'P0001'; end if;
  v_block := app.claim_blocker(r.id);
  if v_block is not null then
    raise exception '%', v_block using errcode = 'P0001', detail = coalesce(app.iso_utc(r.claim_deadline_at), '');
  end if;
  if not coalesce(p_attested, false) then raise exception 'claim_attestation_required' using errcode = '22023'; end if;
  if v_note is not null and char_length(v_note) > 2000 then raise exception 'claim_note_too_long' using errcode = '22023'; end if;

  v_delivered := (r.delivered_at at time zone 'America/Toronto')::date;
  if p_evidence_kind = 'file' then
    if p_evidence_referral is not null then raise exception 'claim_evidence_invalid' using errcode = '22023'; end if;
    if coalesce(cardinality(p_file_ids), 0) not between 1 and 5 then
      raise exception 'claim_evidence_invalid' using errcode = '22023';
    end if;
    select count(*) into v_files from app.referral_claim_files f
     where f.id = any (p_file_ids) and f.referral_id = r.id and f.claim_id is null and f.removed_at is null;
    if v_files <> cardinality(p_file_ids) or v_files <> (select count(distinct x) from unnest(p_file_ids) x) then
      raise exception 'claim_evidence_invalid' using errcode = '22023';
    end if;
    if exists (select 1 from app.referral_claim_files f
                where f.id = any (p_file_ids) and (f.scan_status <> 'clean' or f.sha256 is null)) then
      raise exception 'claim_files_not_ready' using errcode = 'P0001';
    end if;
    v_date := p_prior_process_date;
    -- N2 (BR-20): the claimed referral's window (effective terms), legacy referrals keep 6 months.
    v_months := 6;  -- referral-fee-pivot BR-6
    if v_date is null or v_date >= v_delivered or v_date < (v_delivered - make_interval(months => coalesce(v_months, 6)))::date then
      raise exception 'claim_date_invalid' using errcode = '22023';
    end if;
  elsif p_evidence_kind = 'referral' then
    if coalesce(cardinality(p_file_ids), 0) > 0 or p_evidence_referral is null
       or not app.evidence_referral_ok(r.id, p_evidence_referral) then
      raise exception 'claim_referral_invalid' using errcode = 'P0001';
    end if;
    select (er.delivered_at at time zone 'America/Toronto')::date into v_date
      from public.referrals er where er.id = p_evidence_referral;
  else
    raise exception 'claim_evidence_invalid' using errcode = '22023';
  end if;

  v_deadline := app.add_business_days(now(), 10);
  insert into app.referral_claims (referral_id, source_org_id, target_org_id, filed_by, evidence_kind, evidence_referral_id,
                                   prior_process_date, attested_at, note, contest_deadline_at)
  values (r.id, r.source_org_id, r.target_org_id, auth.uid(), p_evidence_kind,
          case when p_evidence_kind = 'referral' then p_evidence_referral end, v_date, now(), v_note, v_deadline)
  returning id into v_claim;
  if p_evidence_kind = 'file' then
    update app.referral_claim_files set claim_id = v_claim where id = any (p_file_ids);
  end if;

  update public.referrals
     set status = 'declined', decline_reason = 'prior_presentation', decided_at = now(), version = version + 1
   where id = r.id;
  insert into public.referral_status_events (referral_id, from_status, to_status, actor_id, actor_side, reason)
  values (r.id, r.status, 'declined', auth.uid(), 'target', 'prior_presentation');

  perform app.notify_org(r.source_org_id, 'claim.filed', 'Prior-presentation objection on your referral',
    coalesce((select o.name from public.organizations o where o.id = r.target_org_id), 'The partner')
      || ' filed an objection on your referral of ' || r.candidate_label || '. You can contest it until '
      || to_char(v_deadline at time zone 'America/Toronto', 'FMMon FMDD, YYYY, FMHH12:MI AM') || ' ET.',
    '/referrals/' || r.id);
  perform app.audit(r.target_org_id, 'referral.claim_filed', 'referral', r.id,
    jsonb_build_object('evidence_kind', p_evidence_kind));
  return jsonb_build_object('claim_id', v_claim, 'version', r.version + 1, 'contest_deadline_at', v_deadline);
end $$;

-- public.get_referral_presentation (live: 20261117000500): fixed 6-month look-back (BR-6).
create or replace function public.get_referral_presentation(p_referral uuid, p_acting_org uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  r public.referrals;
  p app.referral_presentations;
  c app.referral_claims;
  v_side text;
  v_counts boolean;
  v_claim_status text;
  v_ended boolean;
  v_open_dispute boolean;
  v_claim jsonb;
  v_out jsonb;
  v_months integer;  -- N2
begin
  if auth.uid() is null then raise exception 'unauthenticated' using errcode = '28000'; end if;
  select * into r from public.referrals where id = p_referral;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  if p_acting_org = r.source_org_id and app.sees_referral_as_source(r.id) then
    v_side := 'source';
  elsif p_acting_org = r.target_org_id and app.sees_referral_as_target(r.id) then
    v_side := 'target';
  else
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  select * into p from app.referral_presentations where referral_id = r.id;
  select * into c from app.referral_claims where referral_id = r.id;
  v_counts := app.presentation_counts(r.id);
  v_claim_status := case when c.id is not null then app.claim_effective_status(c.status, c.contest_deadline_at) end;
  v_ended := v_claim_status in ('upheld', 'final') or p.void_reason = 'prior_presentation_upheld';
  v_open_dispute := exists (select 1 from public.disputes d where d.referral_id = r.id and d.status = 'open');

  v_out := jsonb_build_object(
    'side', v_side,
    'status', r.status,
    'version', r.version,
    'delivered_at', r.delivered_at,
    'ownership_protected_until', r.ownership_protected_until,
    'claim_deadline_at', r.claim_deadline_at,
    'claim_business_days_left', app.business_days_left(r.claim_deadline_at),
    'claim_rejected_at', r.claim_rejected_at,
    'review_clock_started_at', r.review_clock_started_at
  );

  if v_side = 'source' then
    v_out := v_out || jsonb_build_object(
      'ownership_state', case
        when r.status = 'already_presented' or r.delivered_at is null then 'not_delivered'
        when p.void_reason = 'released' then 'released'
        when v_ended then 'ended'
        when r.ownership_protected_until <= now() then 'expired'
        else 'protected' end,
      'counts', v_counts,
      'released_at', p.released_at,
      'can_release', r.status in ('withdrawn', 'cancelled', 'declined', 'rejected') and app.release_allowed(r.id),  -- N3 BR-34
      'can_release_on_withdraw', r.status in ('submitted', 'under_review', 'info_requested', 'accepted', 'interviewing', 'offer')
                                 and app.release_allowed(r.id));
  else
    -- N2 (BR-20): the claim form's date bound, from the same rule as file_prior_presentation_claim.
    v_months := 6;  -- referral-fee-pivot BR-6
    v_out := v_out || jsonb_build_object(
      'ownership_state', case
        when v_ended then 'ended'
        when r.ownership_protected_until <= now() then 'expired'
        else 'protected' end,
      'can_claim', app.claim_blocker(r.id) is null,
      'lookback_months', coalesce(v_months, 6),
      'claim_prior_date_min', case when r.delivered_at is not null then
        ((r.delivered_at at time zone 'America/Toronto')::date - make_interval(months => coalesce(v_months, 6)))::date end);
  end if;

  if c.id is not null then
    v_claim := jsonb_build_object(
      'id', c.id,
      'status', v_claim_status,
      'filed_at', c.filed_at,
      'prior_process_date', c.prior_process_date,
      'evidence_kind', c.evidence_kind,
      'note', c.note,
      'contest_deadline_at', c.contest_deadline_at,
      'contest_business_days_left', case when v_claim_status = 'open' then app.business_days_left(c.contest_deadline_at) end,
      'contested_at', c.contested_at,
      'resolved_at', c.resolved_at,
      'resolution', c.resolution,
      'finalized_at', case when v_claim_status = 'final' then coalesce(c.finalized_at, c.contest_deadline_at) end);
    if v_side = 'source' then
      v_claim := v_claim || jsonb_build_object(
        'files', coalesce((select jsonb_agg(jsonb_build_object('n', x.n, 'uploaded_at', x.uploaded_at, 'sha256', x.sha256) order by x.n)
                             from (select row_number() over (order by f.uploaded_at, f.id) as n, f.uploaded_at, f.sha256
                                     from app.referral_claim_files f where f.claim_id = c.id) x), '[]'::jsonb),
        'can_contest', v_claim_status = 'open' and now() < c.contest_deadline_at and not v_open_dispute);
    else
      v_claim := v_claim || jsonb_build_object(
        'evidence_referral_id', c.evidence_referral_id,
        'files', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'file_name', f.file_name, 'mime_type', f.mime_type,
                                                              'size_bytes', f.size_bytes, 'uploaded_at', f.uploaded_at,
                                                              'sha256', f.sha256, 'scan_status', f.scan_status)
                                            order by f.uploaded_at, f.id)
                             from app.referral_claim_files f where f.claim_id = c.id), '[]'::jsonb));
    end if;
  end if;
  return v_out || jsonb_build_object('claim', v_claim);
end $function$;

-- public.transition_referral (live: 20261115000300): no agreement (BR-4).
CREATE OR REPLACE FUNCTION public.transition_referral(p_referral uuid, p_to referral_status, p_reason text, p_expected_version integer, p_acting_org uuid DEFAULT NULL::uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  r public.referrals;
  t public.referral_transitions;
  v_side public.referral_side;
  v_other uuid;
begin
  select * into r from public.referrals where id = p_referral for update;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;

  if p_acting_org is not null then
    v_side := app.acting_side(p_referral, p_acting_org);
  elsif app.sees_referral_as_source(r.id) and app.sees_referral_as_target(r.id) then
    select actor_side into v_side from public.referral_transitions
     where from_status = r.status and to_status = p_to;
    v_side := coalesce(v_side, 'source');
  else
    v_side := app.referral_side(p_referral);
  end if;
  if v_side is null then raise exception 'forbidden' using errcode = '42501'; end if;

  if r.version <> p_expected_version then
    raise exception 'stale_version' using errcode = 'P0001';
  end if;

  select * into t from public.referral_transitions
   where from_status = r.status and to_status = p_to and actor_side = v_side;
  if not found then
    raise exception 'invalid_transition: % -> % by %', r.status, p_to, v_side using errcode = 'P0001';
  end if;
  if t.requires_reason and coalesce(btrim(p_reason), '') = '' then
    raise exception 'reason_required' using errcode = '22023';
  end if;
  -- referral-fee-pivot BR-4: no collaboration agreement gates any move.

  update public.referrals
     set status = p_to, version = version + 1,
         decided_at = case when p_to in ('accepted', 'declined') then now() else decided_at end
   where id = r.id;

  insert into public.referral_status_events (referral_id, from_status, to_status, actor_id, actor_side, reason)
  values (r.id, r.status, p_to, auth.uid(), v_side, left(p_reason, 2000));


  if not app.hidden_from_target(r.status) then
    v_other := case when v_side = 'source' then r.target_org_id else r.source_org_id end;
    perform app.notify_org(v_other, 'referral.status', 'Referral update: ' || replace(p_to::text, '_', ' '),
      r.job_title_snapshot || ' — ' || r.candidate_label, '/referrals/' || r.id);
  end if;
  perform app.audit(case when v_side = 'source' then r.source_org_id else r.target_org_id end,
    'referral.transition', 'referral', r.id, jsonb_build_object('from', r.status, 'to', p_to));
  return r.version + 1;
end $function$;

-- public.presentation_admin_metrics (live: 20261116000200): 'without terms' = without a referral fee.
create or replace function public.presentation_admin_metrics(p_days integer default 30) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_since timestamptz;
  v_out jsonb;
begin
  if not app.is_platform_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  v_since := now() - make_interval(days => least(greatest(coalesce(p_days, 30), 1), 365));
  select jsonb_build_object(
    'days', least(greatest(coalesce(p_days, 30), 1), 365),
    'hits_job', (select count(*) from app.presentation_hits h where h.created_at >= v_since and h.scope = 'job'),
    'hits_client', (select count(*) from app.presentation_hits h where h.created_at >= v_since and h.scope = 'client'),
    'stops', (select count(*) from app.presentation_hits h where h.created_at >= v_since and h.outcome in ('stop', 'sticky')),
    'sticky_stops', (select count(*) from app.presentation_hits h where h.created_at >= v_since and h.outcome = 'sticky'),
    'pending_warnings', (select count(*) from app.presentation_hits h where h.created_at >= v_since and h.outcome = 'warn'),
    'identifier_refusals', (select count(*) from app.presentation_hits h where h.created_at >= v_since and h.outcome = 'identifier_required'),
    'closures', (select count(*) from app.presentation_hits h where h.created_at >= v_since and h.outcome = 'closure'),
    'delivered', (select count(*) from public.referrals r where r.delivered_at >= v_since),
    'claims', (select count(*) from app.referral_claims c where c.filed_at >= v_since),
    'contested', (select count(*) from app.referral_claims c where c.filed_at >= v_since and c.contested_at is not null),
    'releases', (select count(*) from app.referral_presentations p where p.released_at >= v_since),
    'withdrawals', (select count(*) from public.referral_status_events e where e.created_at >= v_since and e.to_status = 'withdrawn'),
    'open_referral_disputes', (select count(*) from public.disputes d where d.kind = 'prior_presentation' and d.status = 'open'),
    'resolved_referral_disputes', (select count(*) from public.disputes d where d.kind = 'prior_presentation' and d.resolved_at >= v_since),
    'resolved_within_5_business_days', (select count(*) from public.disputes d where d.kind = 'prior_presentation'
                                          and d.resolved_at >= v_since and d.resolved_at <= app.add_business_days(d.created_at, 5)),
    'claims_rejected', (select count(*) from public.disputes d where d.kind = 'prior_presentation'
                          and d.resolved_at >= v_since and d.outcome = 'claim_rejected'),
    'referral_open_jobs', (select count(*) from public.jobs j where j.status = 'active' and j.accepts_external_referrals),
    'referral_open_jobs_with_client_key', (select count(*) from public.jobs j join app.job_client_keys k on k.job_id = j.id
                                            where j.status = 'active' and j.accepts_external_referrals),
    -- N2: partner-visible jobs (all have complete terms by construction) and open jobs hidden for missing terms.
    'partner_visible_jobs', (select count(*) from public.jobs j where app.job_partner_visible(j)),
    'referral_open_without_terms', (select count(*) from public.jobs j
                                     where j.status = 'active' and j.accepts_external_referrals
                                       and j.referral_fee_minor is null)  -- referral-fee-pivot BR-2
  ) into v_out;
  return v_out;
end $$;

-- public.submit_referral (live: 20261116000300): p_terms_version → p_fee_version + p_fee_accepted; freezes the fee.
create function public.submit_referral(
  p_candidate uuid,
  p_job uuid,
  p_fields text[],
  p_document_ids uuid[],
  p_consent uuid,
  p_idempotency_key text,
  p_fee_version integer,   -- referral-fee-pivot BR-3: jobs.referral_fee_version the submitter was shown
  p_fee_accepted boolean,  -- BR-3: the sender accepts the referral fee and conditions
  p_note text default null,
  p_acknowledge_pending boolean default false,
  p_new_consent jsonb default null
) returns table (outcome text, referral_id uuid, reference text)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  c public.candidates;
  j public.jobs;
  k public.candidate_consents;
  v_existing uuid;
  v_ref uuid;
  v_consent uuid;
  v_basis text;
  v_scope text;
  v_evidence text;
  g record;
begin
  if auth.uid() is null then raise exception 'unauthenticated' using errcode = '28000'; end if;
  -- Same bucket as the Server Action used to consume (B-1): direct PostgREST calls are limited
  -- too, and the limit is checked before anything else runs (AC-18).
  perform app.enforce_rate_limit('referral.submit', 30, 3600);
  if p_idempotency_key is null or char_length(p_idempotency_key) not between 8 and 200 then
    raise exception 'invalid_idempotency_key' using errcode = '22023';
  end if;

  select r.id into v_existing from public.referrals r where r.idempotency_key = p_idempotency_key;
  if v_existing is not null then
    if not app.can_see_referral(v_existing) then raise exception 'forbidden' using errcode = '42501'; end if;
    return query select 'created'::text, v_existing, null::text;
    return;
  end if;

  perform app.assert_referable(p_candidate, p_job, p_fields);
  select * into c from public.candidates where id = p_candidate;
  -- Serialise with save_job_referral_fee (which locks the job FOR UPDATE) so the fee read here is current.
  select * into j from public.jobs where id = p_job for share;

  if p_consent is not null then
    select * into k from public.candidate_consents where id = p_consent;
    if not found or k.candidate_id <> c.id or k.kind <> 'job_sharing' or k.job_id <> j.id
       or k.revoked_at is not null or (k.expires_at is not null and k.expires_at < now()) then
      raise exception 'sharing_authorization_missing' using errcode = 'P0001';
    end if;
    v_consent := k.id;
  elsif p_new_consent is not null and jsonb_typeof(p_new_consent) = 'object' then
    v_basis := coalesce(nullif(p_new_consent->>'legal_basis', ''), 'consent');
    v_scope := btrim(coalesce(p_new_consent->>'scope', ''));
    v_evidence := btrim(coalesce(p_new_consent->>'evidence', ''));
    if v_basis not in ('consent', 'contract', 'legitimate_interest', 'other_documented')
       or char_length(v_scope) not between 1 and 1000 or char_length(v_evidence) not between 5 and 2000 then
      raise exception 'sharing_authorization_missing' using errcode = 'P0001';
    end if;
  else
    raise exception 'sharing_authorization_missing' using errcode = 'P0001';
  end if;
  perform app.assert_documents_shareable(c.id, p_document_ids);

  -- referral-fee-pivot BR-3: the sender accepts the fee shown; a fee changed since then → fee_changed before
  -- the gate (nothing but the rate-limit hit and this audit event is written).
  if not coalesce(p_fee_accepted, false) then
    raise exception 'fee_acceptance_required' using errcode = '22023';
  end if;
  if j.referral_fee_minor is null then
    raise exception 'job_not_open_for_referrals' using errcode = 'P0001';
  end if;
  if p_fee_version is null or p_fee_version is distinct from j.referral_fee_version then
    perform app.audit(c.organization_id, 'referral.fee_changed', 'job', j.id, '{}');
    return query select 'fee_changed'::text, null::uuid, null::text;
    return;
  end if;

  select * into g from app.submission_gate(c.id, j.id, c.organization_id, j.organization_id, p_acknowledge_pending);
  if g.gate_outcome is not null then
    return query select g.gate_outcome, null::uuid, g.gate_reference;
    return;
  end if;

  -- R2-1: nothing may raise after the gate (a raise would roll back the rate-limit hit and the hit
  -- log). Everything that can fail was validated above; races are turned into a returned code.
  begin
  if v_consent is null then
    insert into public.candidate_consents (organization_id, candidate_id, kind, job_id, legal_basis, scope, evidence, recorded_by)
    values (c.organization_id, c.id, 'job_sharing', j.id, v_basis::public.legal_basis, v_scope, v_evidence, auth.uid())
    returning id into v_consent;
  end if;

  insert into public.referrals (job_id, source_org_id, source_user_id, target_org_id, idempotency_key,
                                job_title_snapshot, candidate_label,
                                referral_fee_minor, referral_fee_currency, referral_fee_terms)  -- BR-3: frozen
  values (j.id, c.organization_id, auth.uid(), j.organization_id, p_idempotency_key, j.title,
          app.referral_label(c.id, p_fields),
          j.referral_fee_minor, j.referral_fee_currency, j.referral_fee_terms)
  returning id into v_ref;
  -- N2 (BR-15): the client key at commit, closed table.
  insert into app.referral_commit_keys (referral_id, client_key) values (v_ref, app.client_key(j.client_name));

  insert into public.referral_candidate_links (referral_id, candidate_id, organization_id, consent_id)
  values (v_ref, c.id, c.organization_id, v_consent);
  insert into app.referral_presentations (referral_id, source_org_id, target_org_id, job_id, candidate_id)
  values (v_ref, c.organization_id, j.organization_id, j.id, c.id);

  insert into public.referral_status_events (referral_id, from_status, to_status, actor_id, actor_side, reason)
  values (v_ref, null, 'submitted', auth.uid(), 'source', left(p_note, 2000));

  perform app.deliver_referral(v_ref, v_consent, p_fields, p_document_ids, p_note, auth.uid());
  perform app.audit(c.organization_id, 'referral.submitted', 'referral', v_ref,
    jsonb_build_object('fields', to_jsonb(p_fields), 'documents', coalesce(cardinality(p_document_ids), 0)));
  exception when others then
    return query select app.safe_error_code(sqlstate, sqlerrm), null::uuid, null::text;
    return;
  end;
  return query select 'created'::text, v_ref, null::text;
end $$;

-- public.submit_referral_for_candidate (live: 20261116000300): p_terms_version → p_fee_version + p_fee_accepted; freezes the fee.
create function public.submit_referral_for_candidate(
  p_candidate uuid,
  p_job uuid,
  p_fields text[],
  p_document_ids uuid[],
  p_idempotency_key text,
  p_fee_version integer,   -- referral-fee-pivot BR-3: jobs.referral_fee_version the submitter was shown
  p_fee_accepted boolean,  -- BR-3: the sender accepts the referral fee and conditions
  p_note text default null,
  p_ttl_days integer default 14,
  p_acknowledge_pending boolean default false
) returns table (outcome text, referral_id uuid, created boolean, destination text, reference text)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  c public.candidates;
  j public.jobs;
  v_existing uuid;
  v_ref uuid;
  g record;
begin
  if auth.uid() is null then raise exception 'unauthenticated' using errcode = '28000'; end if;
  -- BR-9: the 30/h submit limit is still consumed before anything else runs (AC-18).
  perform app.enforce_rate_limit('referral.submit', 30, 3600);
  if p_idempotency_key is null or char_length(p_idempotency_key) not between 8 and 200 then
    raise exception 'invalid_idempotency_key' using errcode = '22023';
  end if;

  select r.id into v_existing from public.referrals r where r.idempotency_key = p_idempotency_key;
  if v_existing is not null then
    if not app.can_see_referral(v_existing) then raise exception 'forbidden' using errcode = '42501'; end if;
    return query select 'created'::text, v_existing, false, null::text, null::text;
    return;
  end if;

  perform app.assert_referable(p_candidate, p_job, p_fields);
  select * into c from public.candidates where id = p_candidate;
  -- Serialise with save_job_referral_fee (which locks the job FOR UPDATE) so the fee read here is current.
  select * into j from public.jobs where id = p_job for share;

  if c.email is null or btrim(c.email::text) = '' then
    raise exception 'candidate_email_missing' using errcode = 'P0001';
  end if;
  perform app.assert_documents_shareable(c.id, p_document_ids);

  -- referral-fee-pivot BR-3: the sender accepts the fee shown; a fee changed since then → fee_changed before
  -- the gate (nothing but the rate-limit hit and this audit event is written).
  if not coalesce(p_fee_accepted, false) then
    raise exception 'fee_acceptance_required' using errcode = '22023';
  end if;
  if j.referral_fee_minor is null then
    raise exception 'job_not_open_for_referrals' using errcode = 'P0001';
  end if;
  if p_fee_version is null or p_fee_version is distinct from j.referral_fee_version then
    perform app.audit(c.organization_id, 'referral.fee_changed', 'job', j.id, '{}');
    return query select 'fee_changed'::text, null::uuid, false, null::text, null::text;
    return;
  end if;

  select * into g from app.submission_gate(c.id, j.id, c.organization_id, j.organization_id, p_acknowledge_pending);
  if g.gate_outcome is not null then
    return query select g.gate_outcome, null::uuid, false, null::text, g.gate_reference;
    return;
  end if;

  -- R2-1: nothing may raise after the gate; races become a returned code.
  begin

  insert into public.referrals (job_id, source_org_id, source_user_id, target_org_id, idempotency_key,
                                job_title_snapshot, candidate_label, status,
                                referral_fee_minor, referral_fee_currency, referral_fee_terms)  -- BR-3: frozen
  values (j.id, c.organization_id, auth.uid(), j.organization_id, p_idempotency_key, j.title,
          app.referral_label(c.id, p_fields), 'awaiting_candidate',
          j.referral_fee_minor, j.referral_fee_currency, j.referral_fee_terms)
  returning id into v_ref;
  -- N2 (BR-15): the client key at commit, closed table.
  insert into app.referral_commit_keys (referral_id, client_key) values (v_ref, app.client_key(j.client_name));

  insert into public.referral_candidate_links (referral_id, candidate_id, organization_id, consent_id)
  values (v_ref, c.id, c.organization_id, null);
  insert into app.referral_presentations (referral_id, source_org_id, target_org_id, job_id, candidate_id)
  values (v_ref, c.organization_id, j.organization_id, j.id, c.id);
  perform app.write_fingerprints(v_ref, c.id);

  -- N9: no usable token yet. issue_candidate_request_token (service role) issues it.
  insert into public.referral_candidate_requests (referral_id, organization_id, candidate_id, channel, destination,
    token_hash, requested_fields, requested_document_ids, note, expires_at)
  values (v_ref, c.organization_id, c.id, 'email', c.email::text, null, p_fields,
          coalesce(p_document_ids, '{}'), nullif(btrim(coalesce(p_note, '')), ''),
          now() + make_interval(days => least(greatest(coalesce(p_ttl_days, 14), 1), 30)));

  insert into public.referral_status_events (referral_id, from_status, to_status, actor_id, actor_side, reason)
  values (v_ref, null, 'awaiting_candidate', auth.uid(), 'source', null);

  perform app.audit(c.organization_id, 'referral.submitted', 'referral', v_ref,
    jsonb_build_object('fields', to_jsonb(p_fields), 'documents', coalesce(cardinality(p_document_ids), 0),
                       'awaiting_candidate', true));
  exception when others then
    return query select app.safe_error_code(sqlstate, sqlerrm), null::uuid, false, null::text, null::text;
    return;
  end;
  return query select 'created'::text, v_ref, true, c.email::text, null::text;
end $$;

revoke execute on function public.submit_referral(uuid, uuid, text[], uuid[], uuid, text, integer, boolean, text, boolean, jsonb) from public, anon;
grant execute on function public.submit_referral(uuid, uuid, text[], uuid[], uuid, text, integer, boolean, text, boolean, jsonb) to authenticated;
revoke execute on function public.submit_referral_for_candidate(uuid, uuid, text[], uuid[], text, integer, boolean, text, integer, boolean) from public, anon;
grant execute on function public.submit_referral_for_candidate(uuid, uuid, text[], uuid[], text, integer, boolean, text, integer, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- 8. get_opportunities (live: 20261215001000): the referral fee instead of terms, split and estimated share (BR-7).
--    p_scope and is_internal unchanged. Fee columns are null on own-job (internal) rows.
-- ---------------------------------------------------------------------------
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
  is_internal boolean)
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
    j.own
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

-- ---------------------------------------------------------------------------
-- 9. BR-1: commission / agreement / invoice / payment evidence / fee notice / amendment / N3 hire-report RPCs are
--    unreachable from client roles (every overload). service_role keeps EXECUTE for the cleanup migration.
-- ---------------------------------------------------------------------------
do $$
declare
  f record;
begin
  for f in
    select p.oid::regprocedure as sig
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = any (array[
       'publish_commission_rule', 'confirm_agreement', 'report_hire', 'record_invoice', 'record_payment_evidence',
       'review_payment_evidence', 'open_dispute', 'resolve_dispute', 'save_job_terms', 'get_jobs_terms_state',
       'admin_amend_referral_terms', 'admin_get_referral_terms', 'get_referral_terms_context',
       'complete_fee_details', 'get_referral_hire_state', 'admin_get_hire_record', 'admin_set_hire_record_note',
       'admin_list_hire_tasks', 'admin_record_fee_notice', 'get_placement_fee_state',
       'file_hire_report', 'contest_hire_report', 'rebut_hire_report', 'get_hire_reports',
       'register_hire_evidence', 'list_hire_evidence_files', 'remove_hire_evidence', 'authorize_hire_evidence',
       'request_authorization_check', 'submit_authorization_evidence',
       'admin_list_hire_reports', 'admin_hire_report_flags', 'admin_get_hire_report', 'admin_set_hire_report_fields',
       'admin_decide_hire_report', 'admin_open_authorization_check', 'admin_decide_authorization_check',
       'admin_get_authorization_checks', 'create_placement_charge'])
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f.sig);
  end loop;
end $$;

-- BR-1/BR-5: no new N3 hire evidence uploads (the storage insert policy uses this predicate). Orphans are purged by
-- the worker's existing maintenance.
create or replace function app.can_upload_hire_evidence(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select false;
$$;
