# QA report: ux-simplification (server side, HARDEN mode)

QA Engineer · 2026-11-17 · branch `design-tokens` (uncommitted) · scope: Server Actions, queries, RLS, pure helpers. The e2e layer is in a separate report (another QA engineer).

## Verdict: **FAIL**

Two **major** bugs block acceptance. Both are new with this work, both belong to **backend**, and both have a failing test that reproduces them:

1. **B-1**: `createCandidate` with `intent=activate` and an expiry date that can't be parsed saves a half-created candidate. It should be a pure validation failure.
2. **B-2**: The new paginated lists crash on any page past the end (PostgREST 416 → thrown error → error page).

Everything else in the brief held up: tenant isolation, admin-only lookup, the search narrowing rules, injection resistance, the commissions embedded search, the org-creation rules gate, and the resume type/size/rate checks. One more **major** (B-3, URL length on the sent-side search) is reproduced at the gateway. It is not yet reproduced with real data.

## New tests

- `tests/integration/ux-simplification-qa.test.ts`: 80 tests, real local Supabase. Server Actions are called directly with forged FormData. Only `createClient`, `getGlobalT` and `revalidatePath` are mocked, following the existing `terms-amend-action-qa` pattern.
- `tests/unit/ux-simplification.test.ts`: 42 tests.

## Rule → test → result

| # | Rule (brief) | Test(s) | Result |
|---|---|---|---|
| 1a | createOrganization doesn't overwrite an existing profile's headline/specialties/regions, even when they are forged into the post | int §1 "creating another org keeps the profile's…" | PASS |
| 1b | First org needs no profile fields | int §1 "first org for a new user" | PASS |
| 1c | N10 BR-6: no org without both acceptances, a version and a locale; a stale/unknown version is refused; no org and no membership are left behind | int §1 6× it.each (no org acc., no member acc., "false", no version, random version, no locale) | PASS |
| 1d | Schema drops the profile fields; acceptances default to false | unit `createOrganizationSchema` | PASS |
| 2a | Plain create: draft, legal_basis=consent, no consent row, `?created=1` | int §2 "plain create" | PASS |
| 2b | intent=activate: consent kind=processing with the posted basis, recorded_by=caller, org=caller; status becomes active_for_matching; `matching=1` | int §2 "intent=activate: consent recorded…" | PASS |
| 2c | intent=activate with consent validation failures (short/missing evidence, short scope, missing/forged basis): field errors on `consent*` and **nothing created** | int §2 5× it.each | PASS |
| 2d | Invalid candidate fields + invalid consent: both error sets reported, nothing created | int §2 "invalid candidate fields + valid activation" | PASS |
| 2e | intent=activate with an unparseable `consentExpiresAt`: validation failure, nothing created | int §2 3× "unparseable expiry" | **FAIL (B-1)** |
| 2f | Forged organization_id/owner_id/status/legal_basis/candidateId/kind/jobId are ignored; consent is forced to processing for the new candidate; without an exact `intent=activate` the candidate stays draft | int §2 "forged tenant / ownership…" | PASS |
| 2g | Not a member of the slug's org: not-found, nothing written (resume or consent included) | int §2 "a slug of an org the caller doesn't belong to" | PASS |
| 2h | Valid PDF stored at `<callerOrg>/<candidate>/<uuid>.pdf`, recorded, one `candidate.upload` hit | int §2 "a valid PDF resume…" | PASS |
| 2i | Wrong-type resume: creation not blocked, nothing stored | int §2 "a wrong-type resume…" | PASS (no `resume=failed` flag: see O-2) |
| 2j | Oversized PDF (10 MiB + 1): creation not blocked, nothing stored, `resume=failed` | int §2 "an oversized PDF…" | PASS |
| 2k | Upload rate limit (30/h) also applies to the create-time resume: candidate saved, no file, `resume=failed`, activation still applied | int §2 "the upload rate limit…" | PASS |
| 2l | updateCandidate without legalBasis keeps the stored legal_basis; a posted basis still applies | int §2 "updateCandidate without legalBasis…"; unit "legalBasis is optional" | PASS |
| 2m | updateCandidate on another org's candidate id: refused, nothing changed | int §2 "updateCandidate on another org's candidate id" | PASS |
| 2n | "Recruiter without candidates:write" | n/a: every role (`recruiter`, `recruiter_manager`, `org_admin`) has `candidates:write` (`src/server/authorization/permissions.ts`) | N/A |
| 3a | getOrganizationCountry / getOrgCountry return the caller's own org; a context pointing at another org returns null (RLS) | int §3 | PASS |
| 3b | getOrgCountry / getLatestJobTerms require jobs:read | int §3 | PASS |
| 3c | getLatestJobTerms returns the newest own job version and never another org's, even a partner whose terms RLS lets it read (`can_read_referral_terms`) | int §3 | PASS |
| 4a | suggestFromDescription removed; `src/features/jobs/schemas.ts` unchanged (`git diff HEAD --quiet` → unchanged) | unit "jobs schema unchanged" (open draft without client / non-permanent / no fee rate refused; attestation carried) | PASS |
| 4b | DB still refuses unattested terms on a draft (`terms_attestation_required`); nothing published; job stays closed | int §4 | PASS |
| 5 | lookupReferralSummary: job owner / sourcing recruiter / outsider get `errors.forbidden` and no data; admin gets exactly `{jobTitle, sourcingOrgId, sourcingOrg, hiringOrgId, hiringOrg}` (no candidate name); unknown id → null; "", non-uuid, injection, null and object ids refused | int §5 | PASS |
| 6a | Received search (job owner): matches label, job title and source org name; **not** the candidate's real name; another org's name/titles surface nothing | int §6 "received side (job owner)…" | PASS |
| 6b | Received tab counts equal the totals for the same term | int §6 "counts match" | PASS |
| 6c | Sent search (source admin): real candidate name, job title, target org name; scoped correctly per target | int §6 "sent side (source admin)" | PASS |
| 6d | Sent search (plain recruiter, RD-036) never reveals a colleague's referral | int §6 "sent side (plain recruiter)" | PASS |
| 6e | Outsider org: no A/B rows for any term | int §6 "outsider org" | PASS |
| 6f | Injection: 32 payloads (`x,id.gt.0`, `x),or(id.not.is.null`, `*`, `%`, `"`, `'`, `\`, `.`, `%2C`, NUL, unicode, 5000 chars…) on received / sent / commissions / audit / jobs search. No error, always a subset of the unfiltered set | int §6 32× it.each | PASS |
| 6g | Commissions search (`referrals!inner` + `.or(…, { referencedTable: "referral" })`) **works**: by job title it returns exactly the placement (total=1) for both sides, by label too; no match → 0; outsider → none; real name → 0 | int §6 "commissions search…" | PASS |
| 6h | listPlacementsPage requires commissions:read | int §6 | PASS |
| 6i | Page past the end returns an empty page | int §6 3× (page 2, 50, 1 000 000) | **FAIL (B-2)** |
| 6j | Page 0 / negative clamped to 1 by the query layer | int §6 | PASS |
| 6k | listNotifications: only own rows (even with a forged tenant id), unread count right, 25/page, no overlap between pages | int §6b | PASS |
| 6l | listAuditEvents: recruiter → AuthorizationError; search narrows on action / entity_type; scoped to the org (admin and manager pointing at another org get 0) | int §6b | PASS |
| 6m | Sent-side search URL stays under gateway limits | gateway probe (see B-3) | **FAIL (B-3)**, gateway-level evidence |
| 7a | searchTerm: non-strings, delimiters, quotes, cap at 80, idempotent | unit | PASS |
| 7b | pageParam: "", 0, negative, NaN, Infinity, 1e400, arrays, numbers → 1; fractional values floored | unit | PASS (see O-4) |
| 7c | DISCLOSURE_FIELDS keys/order identical to HEAD; DEFAULT_DISCLOSURE identical to the HEAD defaults with no identifying key; groups cover every key exactly once; identity = full_name/email/phone; schema uses DISCLOSURE_KEYS | unit | PASS |
| 7d | termsFormContext: prefill passed for a new job with no attestation in it; ignored when a current version exists; defaults to null | unit | PASS |
| 7e | Minimum fee only carried when currencies match; attestation never prefilled | code review of `terms-fields.tsx:113-117` (`cur \|\| src.currency === salaryCurrency`) and `:487` (checkbox has no `defaultChecked`) | PASS (by reading; client component, e2e layer) |
| 7f | chipReasonText | not unit-tested: lives in a `"use client"` component file (`review-queue.tsx:530`); trivial | NOT COVERED |
| — | api-surface: no new RPC/table from this feature | `api-surface.test.ts` passes. Its diff only adds the 4 deletion RPCs (owner's earlier work) | PASS |
| — | No migration from this work | `supabase/migrations`: only the owner's untracked `20261117001300_self_account_deletion.sql` and `20261117001400_organization_deletion.sql`; no tracked migration modified | PASS |

## Bugs

### B-1 (major, backend): an unparseable consent expiry half-creates a candidate
`src/features/candidates/actions.ts:71-73` validates the activation block with `consentSchema`. In that schema, `expiresAt` is `z.string().optional()` with no date check (`src/features/candidates/schemas.ts:112`). So `consentExpiresAt=not-a-date` passes validation. The candidate is inserted (`:84-97`), then the consent insert fails in Postgres (invalid date), and the action redirects with `matching=failed`. The brief requires that validation failures create nothing. The "saved first, report on the detail page" design is only for failures after validation.
- Repro: as an org member, post `createCandidate(slug, null, FormData{ fullName: "X", intent: "activate", consentLegalBasis: "contract", consentScope: "Recruitment for software roles", consentEvidence: "Signed intake form", consentExpiresAt: "not-a-date" })`. The same happens with `2026-13-45` and `31/12/2027`.
- Expected: `{ ok: false, fieldErrors: { consentExpiresAt: [...] } }`, no candidate.
- Actual: redirect `/workspace/<slug>/candidates/<id>?created=1&matching=failed`, and a draft candidate exists.
- Test: `ux-simplification-qa.test.ts` "intent=activate with an unparseable expiry …" (3 failing cases).
- Fix hint: validate `expiresAt` as an ISO date (optionally a future one) in `consentSchema`. That also hardens `recordConsent`, which today returns a raw DB error for the same input.

### B-2 (major, backend): a page past the end crashes the new paginated lists
`listJobs` (`src/features/jobs/queries.ts:9-27`), `listPlacementsPage` (`src/features/commissions/queries.ts:34-48`), `listNotifications` (`src/features/notifications/queries.ts:7-19`) and `listAuditEvents` (`src/features/audit/queries.ts:12-27`) all call `.range()` with `count: "exact"`. When the offset is past the total, PostgREST answers **416 PGRST103 "Requested range not satisfiable"**. Each function then `throw`s, and the page renders the error boundary instead of an empty state.

This is reachable without a hand-typed URL. For example: be on page 2 of a filtered jobs list and archive or close a job so the filter drops to 25 or fewer, then refresh or come back. Stale bookmarks and shared links also trigger it. The received queue (`listReceivedQueue`, `src/features/referrals/queries.ts:120-123`) has the same behavior, but that one predates this work.
- Repro: `listJobs(ctx, { page: 2 })` for an org with 25 or fewer jobs (the same applies to the other three lists).
- Expected: `{ rows: [], total: N, page: 2 }`, or a clamp to the last page.
- Actual: `PGRST103 Requested range not satisfiable` is thrown.
- Test: "page %i past the end returns an empty page…" (pages 2, 50, 1 000 000; all 5 lists fail).
- Fix hint: treat `error.code === "PGRST103"` as an empty page, or re-query the last page, in one shared helper.

### B-3 (major, backend; reproduced at the gateway, not yet with real data): sent-side search can exceed the URL length limit
`referralSearchFilter` (`src/features/referrals/queries.ts:399-420`) puts up to 50 org ids, 100 job ids and **200 referral ids** into the `or=` query string. On the sent side, a short or common term ("a", "e", a frequent surname) in an agency with many referred candidates gives up to 200 referral uuids plus 50 org uuids, about 10 KB. That URL is GET-ed together with the long `select`.

Probe against the local gateway with the exact filter shape:

| Filter contents | URL length | Gateway response |
|---|---|---|
| 50 orgs + 100 jobs | 6 055 | passes (401 for anon) |
| 50 orgs + 200 referral ids | 9 951 | **414 URI too long** |
| 50 orgs + 100 jobs + 200 referral ids | 13 863 | **414 URI too long** |

The `throw error` then crashes the Sent tab. The received side (50 + 100 ids, about 6 KB plus the select) is close to the limit too.
- Repro script: `/private/tmp/claude-501/-Users-naortartarotti--claude-spares-spare-j3qWOj/a8a15630-17d4-41d6-91a8-b09e9fe236cb/scratchpad/urlprobe.mjs` (local env only).
- Fix hint: do the name lookup server-side, with an RPC or a view that filters on `referral_candidate_links → candidates.full_name` in SQL. Or cap the id lists far lower (e.g. 50 in total) and accept a partial match.
- I did not build a 200-referral fixture. The limit is proven at the gateway, and the id counts come from the code.

### O-1 (minor, backend, predates this work but now one click): activation with an expiry already in the past turns matching on
Posting `intent=activate` with `consentExpiresAt=2000-01-01` gives `matching=1` and `active_for_matching`: `applyStatus` only checks `revoked_at is null` (`actions.ts:157-170`). The old recordConsent + setCandidateStatus pair behaved the same way. Logged by the probe test "expiry date already in the past". Product decision: should the form refuse past dates?

### O-2 (minor, backend/frontend): a wrong-type resume is dropped without telling the user
`actions.ts:101` skips files whose type isn't allowed, so no `resume=failed` flag is set. The client only keeps PDF/DOCX (`resume-import.tsx:83`, `KEEPABLE`), so only forged posts reach this path. Acceptable, noted for completeness.

### O-3 (minor, backend, predates this work): file type is trusted from the client-declared MIME
`storeDocument` (shared with `uploadDocument`) checks `file.type` and does not sniff magic bytes. It behaves exactly as `uploadDocument` did before. Not a regression.

### O-4 (minor, backend, predates this work): the received queue parses `?page=` without `pageParam`
`src/app/workspace/[orgSlug]/referrals/page.tsx:119` uses `Math.max(1, Number(sp.page) || 1)`. A fractional page (e.g. `1.5`) becomes a fractional `.range()` offset. The new lists use `pageParam` and are fine.

### N-1 (outside this feature; owner's deletion work): `network-rules-gate.test.ts` fails
In "the gate exemption flag is set only by the documented exempt RPCs" (`tests/integration/network-rules-gate.test.ts:154`), the list now also contains `app.close_organization` and `public.delete_own_account`. They come from the untracked `20261117001300/001400` migrations. Whoever owns account/organization deletion should either justify them and add them to the list, or remove the exemption.

## Security checklist
- Forged / extra args to Server Actions: org id, owner, status, consent kind/job/candidate, profile fields on org create are all ignored (Zod strips them, the tenant comes from the slug membership). Not-a-member → notFound, nothing written. PASS
- Another tenant's ids: updateCandidate on a foreign candidate is refused; queries with a foreign tenant id return nothing (RLS); getLatestJobTerms never returns partner terms. PASS
- Job owners never get candidate identity through search: real-name search on the received side and in commissions returns 0; lookupReferralSummary has no candidate data. PASS
- Injection through search terms: 32 payloads, no error, never a superset. PASS (B-3 is a size problem, not an injection)
- PII in logs/errors: the new code logs nothing. The resume-failure path swallows the error and only sets a flag. PASS
- Rate limits: org.create 5/h and candidate.upload 30/h both apply on the new paths. lookupReferralSummary is admin-only, read-only and not rate-limited (acceptable).
- XSS / open redirects: the new redirects are built from the validated slug plus a DB id. I did not exercise React rendering of search terms (that is the e2e layer).

## Commands run (local Supabase only; env exported inline via a wrapper that maps `supabase status -o env` to the variable names the tests read and blanks the external API keys; `.env.local` untouched; no db reset; no app server)

```
npm run lint
→ eslint clean; "Design tokens: no hardcoded colors, shadows or fonts."  exit 0

npm run typecheck
→ "✓ Types generated successfully", tsc clean  exit 0   (after fixing one TS2454 in my own new test)

npm test
→ Test Files 37 passed (37) · Tests 367 passed (367)

npm run test:integration   (full suite, once)
→ Test Files 2 failed | 22 passed (24) · Tests 4 failed | 607 passed (611) · 151 s · exit 1
   × ux-simplification-qa: page 2 / 50 / 1000000 past the end … (B-2)
     "jobs: PGRST103 Requested range not satisfiable", "placements: PGRST103 …",
     "notifications: PGRST103 …", "audit: PGRST103 …", "received: PGRST103 …"
   × network-rules-gate: the gate exemption flag is set only by the documented exempt RPCs (N-1)
     + "app.close_organization", + "public.delete_own_account"
   api-surface.test.ts: passed

npx vitest run -c vitest.integration.config.mts tests/integration/ux-simplification-qa.test.ts   (after adding the B-1 / O-1 probes)
→ Tests 6 failed | 74 passed (80)
   × unparseable expiry not-a-date / 2026-13-45 / 31/12/2027 (B-1):
     + "created": "1", "redirect": "/workspace/<slug>/candidates/<id>?created=1&matching=failed"
   × page 2 / 50 / 1000000 past the end (B-2)
   probe: past expiry → {"redirect":"…?created=1&matching=1","status":"active_for_matching"} (O-1)
```

## What I could not run or cover
- The full integration suite ran before the B-1 / O-1 tests were added. Those were run afterwards in the single-file run above.
- B-3 is proven at the gateway with synthetic ids, not with a 200-referral fixture. Hosted gateway limits may differ.
- I did not unit-test the client-only logic (TermsFields minimum-currency rule, chipReasonText). I verified it by reading the code; it belongs to the e2e/frontend layer.
- No UI, locale, or browser checks (out of scope; the other QA engineer covers e2e).
