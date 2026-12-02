# QA report: UX simplification, E2E layer (HARDEN)

## Round 3 (2026-11-17, layout fixes for -03/-04) — current verdict: **PASS**

Re-synced, rebuilt once (exit 0), same isolated setup (`next start -p 3117` + worker, local stack, port 3000 untouched, own PIDs stopped, no reset). App tree unchanged during the run (`diff -rq src` clean).

**Full suite on the final code: 68 passed (4.8m)**, 0 failed. The 68 include QA-UX-E2E-01's `test.fail` (expected failure, bug still open). Tail:
```
  ✓  67 … simplified-journey.spec.ts:86:1 › an imported PDF resume is attached to the new candidate as a document (1.1s)
  ✓  68 … simplified-journey.spec.ts:102:1 › the first job publishes blank terms; the second job starts from them, collapsed, attestation unticked (2.1s)

  68 passed (4.8m)
```
AC-101 (the N3 375px loop, which failed in round 2 on pt `/admin/hire-reports`) now passes.

Page-level horizontal overflow at 375px (`scrollWidth − innerWidth`, platform admin):

| Page | en | fr | pt |
|---|---|---|---|
| /admin/rules | 0px | 0px | 0px |
| /admin/evidence | 0px | 0px | 0px |
| /admin/disputes | 0px | 0px | 0px |
| /admin/hire-reports | 0px | 0px | 0px |

QA-UX-E2E-03 and -04: **fixed**. No spec changes this round. Only open item: **QA-UX-E2E-01** (major, backend, pre-existing), still locked in by its `test.fail`.

## Round 2 (2026-11-17, after the coordinator's fixes) — verdict at the time: FAIL (minor only), superseded by Round 3

Re-synced the scratch copy, rebuilt against the local stack exactly as in round 1, ran `next start -p 3117` + worker, re-ran the full suite. Port 3000 untouched; my PIDs stopped afterwards; no `db:reset`. App tree unchanged between rebuild and final run (`diff -rq src` clean).

**Final full run: 67 passed, 1 failed (4.7m)** — 68 tests, the 67 include the expected failure QA-UX-E2E-01 (`test.fail`). Tail:
```
  ✘  60 … referral-claims-two-sided-hire.spec.ts:231:1 › AC-101: N3 screens at 375px in en, fr and pt have no horizontal scroll …
    Error: pt N3 Ops /admin/hire-reports: ul "Comprovantes de pagamento2 pendentesDisp" → 578px | li "Relatos de contratação" → 578px | a "Relatos de contratação" → 578px
    Expected: <= 1
    Received:    3
  1 failed
  67 passed (4.7m)
```
The one failure is a real app bug (QA-UX-E2E-04 not fully fixed), not a spec problem. `npx eslint tests/e2e` and `npx tsc --noEmit -p .` exit 0.

First run in this round (before my spec updates): 63 passed, 3 failed, 2 did not run — `onboarding.spec.ts` and `network-rules-qa` onboarding (`getByRole('checkbox')` expected 2, received 1) and AC-101 (above).

### Status of round-1 findings
| ID | Status | Evidence |
|---|---|---|
| QA-UX-E2E-01 (backend, work_arrangements reported as changed) | **Open** | `test.fail` still fails as expected |
| QA-UX-E2E-02 (onboarding stale/noisy errors) | **Fixed** | `onboarding.spec.ts` now asserts: no "3–48 characters" error on an empty name, the name error clears on edit, the URL-taken error survives a name edit and clears on URL edit |
| QA-UX-E2E-03 (`/admin/rules` scroll at 375px) | **Open — cause found** (see below) | probe: en 95px, pt 156px |
| QA-UX-E2E-04 (Cases tabs) | **Partly fixed**: the strip itself now scrolls inside its nav, but pt still overflows 3px on every Cases tab and 8px on `/admin/evidence` | AC-101 fails; probe below |
| QA-UX-E2E-05 (Report a hire as primary) | **Fixed** | both sides asserted (below) |

### QA-UX-E2E-03 culprit (`/admin/rules`, minor, frontend) — measured, not fixed
The earlier hypothesis (hidden table header) was wrong: those `th` rects are clipped by `sr-only`. Measured min-content: the **split tiles row** `div.flex.h-24.gap-2` (`src/app/admin/rules/page.tsx:36-39`) has min-content 396px (en) / 457px (pt). Each tile's label is `truncate` (`white-space: nowrap`), and a flex item's min-content contribution ignores its `min-w-24`, so the three nowrap labels sum up. That widens the auto-sized tracks of the two grids above it, which have no `minmax(0,1fr)`: `page.tsx:31` `div.grid gap-6 xl:grid-cols-5` (min-content 438/499) and `page.tsx:29` `div.grid gap-6` (page wrapper). The sticky header (`-mx-4`) then stretches to 470/531px. Setting `grid-template-columns: minmax(0,1fr)` on the wrapper alone only drops 95→79px; the inner grid at :31 must be constrained too (or `min-w-0`/`overflow-hidden` on the tiles' Panel).

### QA-UX-E2E-04 remaining culprits (pt, minor, frontend)
- **3px on all Cases tabs:** the count badge's `<span className="sr-only"> {t("nav.pending")}</span>` (`src/features/admin/components/cases-header.tsx:45`) is `position: absolute`. The `nav` at `:26` has `overflow-x-auto` but is not positioned, so the absolute span escapes the clip and ends at 377.6px. Making the nav `relative` (or the `li`/`a`) contains it.
- **+5px on `/admin/evidence`:** the payment-evidence cards (`ul.grid gap-3 lg:grid-cols-2` → card min-content 351px) widen the page wrapper `div.grid gap-6` (`src/app/admin/evidence/page.tsx:30`), which lacks `grid-cols-[minmax(0,1fr)]` (the hire-reports page has it).
- Also seen on `/admin/disputes`: the filter chip strip `nav.-mx-1 overflow-x-auto px-1` reaches 363px (inside the viewport; no overflow by itself).

### Onboarding acceptance block: which form each run saw
- **Round 1 run:** TWO separate checkboxes ("I’ve read the Network Rules and I accept them personally." / "I accept the Network Rules on behalf of {org}, and I have the authority to do so."), status line "Tick both boxes to continue.", "Network Rules" in each statement linking to `/network-rules` in a new tab. No inline rules text and no language switch in either run.
- **Round 2 run:** ONE combined checkbox ("I’ve read the Network Rules and I accept them personally and on behalf of {org}, and I have the authority to do so."; `acceptance-block.tsx:79,247-248`, key `network.accept.both`), status "Tick the box to continue.", "Network Rules" links to `/network-rules`. Both acceptances are still written (specs assert the org and member acceptance rows and locales). Specs now follow this form.
- **For the PM/legal (not a test failure):** N10 BR-6 / spec §2.1 asked for "both explicit statements"; one tick now records both. The coordinator's note described "the two statements" — confirm the single combined tick is the intended reading of BR-6.

### Specs changed in round 2 (and why)
- `referral-claims-two-sided-hire.spec.ts`: test 1 opens Report a hire via `chooseMoreAction` and asserts it is **not** a button while the referral is `submitted` (in progress). New test "QA-UX-E2E-05": after B declines, the sourcing side gets **Report a hire as the primary button** and the dialog opens.
- `onboarding.spec.ts`: single combined checkbox, "Tick the box to continue.", Network Rules link href `/network-rules…`; QA-UX-E2E-02 assertions (no URL error on empty name; errors clear on edit of their own field only).
- `network-rules-qa.spec.ts`: onboarding test uses the combined checkbox and fr copy "Cochez la case pour continuer."; the "no rules language switch" check now targets the switch itself (`button[lang][aria-pressed]`) instead of an "English" button, which the page-level language menu also matches.
- `simplified-journey.spec.ts`: ticks the combined statement.

---

# Round 1 (superseded where Round 2 says so)

Date: 2026-11-17 · Branch `design-tokens` (uncommitted) · Layer: Playwright E2E only. Integration and unit tests were handled by the other QA engineer and are not covered here.

## Verdict: **PASS** (E2E), with 1 pre-existing backend bug and 4 minor findings

The full suite passes against an isolated build on the local stack: **67 passed**, one of them a `test.fail` that reproduces QA-UX-E2E-01. Every spec the redesign broke now follows the new UI. No assertion was weakened. Wherever a test used to check "button X is absent", it now also checks that X is not an item under "More actions" (`expectActionUnavailable`). The UX change itself introduced no blocker or major regression.

## Environment (isolated, nothing shared with the owner's dev server)
- **App build:** the working tree was rsynced into the scratchpad, without `node_modules`, `.next`, `.git` or `.env*`. `node_modules` is an APFS clone (`cp -cR`). The build there ran with the local Supabase env exported: `NEXT_PUBLIC_*`, `APP_ENV=test`, `SUPPORT_EMAIL=support@example.test`, OpenAI and email-hook keys empty, and a fake `RESEND_API_KEY` backed by a `--require` fetch stand-in that writes mails to `QA_EMAIL_CAPTURE_DIR`. The repo's `.next` and `.env.local` were never written.
- **Processes:** `next start -p 3117` and the worker ran from the copy. Both were stopped by PID afterwards. Port 3000 (the owner's `next dev`) was untouched and still listening at the end.
- **Rebuild:** halfway through, other agents changed app code in the repo (pagination fallback in `*/queries.ts`, `expiresAt` validation, i18n). I re-synced and rebuilt before the final run, so the final results are for the tree as of about 18:40.
- **Data:** no `db:reset`. Seeding only through `tests/e2e/support.ts` and spec helpers.

## Change → spec → result

| # | Change | Spec(s) / test | Result |
|---|---|---|---|
| 1 | One-screen onboarding | `onboarding.spec.ts` (rewritten). Checks: no stepper or Continue; no profile or review step; URL and currency derived behind "Edit"; country combobox; both statements gate "Create organization"; empty-name validation; taken slug refused with data and ticks kept; no overflow at 375px; DB rows. `network-rules-qa.spec.ts`: fr onboarding stores fr-CA (AC-14/15). The language-switch check (AC-17) moved to the gate, because the onboarding card no longer has a switch. `simplified-journey` #1 | PASS |
| 2 | Import-first new candidate | `simplified-journey.spec.ts` #2–#4. Checks: import on top; only the name visible; groups collapsed; no source chips or top-level legal basis; "Save & turn on matching" refused without evidence; with evidence → `active_for_matching` plus a consent row; plain save → draft, no consent; an imported PDF is attached as a `candidate_documents` row | PASS |
| 3 | New job: prefilled and collapsed terms, More requirements, tag inputs, no Suggest | `job-terms-card.spec.ts` #1 (first job: card open, attestation unticked, no Suggest, tags, salary under "More requirements") and #2 (second job: "From your last published job", fields hidden, "Edit terms", attestation unticked). `simplified-journey` #5: the second job publishes the same terms; nothing is created without the attestation | PASS |
| 4 | Referral detail: one primary button plus "More actions"; Decline uses chips | `duplicate-presentation.spec.ts`: File objection and Release from the menu; absence checked in both button and menu. New test: Decline from the menu with the 7 review-queue chips, "Other" needs a note, `decline_reason=skills` stored; Withdraw is a source-side menu item; Decline unavailable after declining. `candidate-confirmation-integrity.spec.ts`: Resend is a menu item while the link is live and the primary button when the email is not sent or expired; the awaiting and not-sent flashes are merged into the next-step bar. `referral-claims…`: Report a hire and Record hire unavailable in the menu as well | PASS |
| 5 | Submit referral composer | `journey.spec.ts` #1: sticky `[data-action-bar]` holds Submit; full terms behind "Show full terms"; legal basis "Legal basis: Consent" behind "Change", select focused on open | PASS |
| 6 | Hire dialogs | `journey` #5 (no "unknown" checkbox). `referral-claims` V4 (acceptance date optional and empty; "This job" preselected). Report-a-hire evidence list and objection flows still pass (`referral-claims` #1, `duplicate` #3) | PASS. The single-role-as-text case is not covered: every reachable fixture offers two roles |
| 7 | Candidate public page | `candidate-confirmation-integrity` happy path: fields hidden until "Edit my details", focus moves to Full name, edit and confirm work | PASS. One bug surfaced (QA-UX-E2E-01, pre-existing backend) |
| 8 | Navigation | New `navigation.spec.ts`. Checks: "Matches" and no "Suggestions"; no Team in the sidebar; bell on 6 pages; Settings tabs = Organization, Team, Connectors, Compliance; privacy, audit and standing highlight Compliance and are linked from it; admin nav has "Cases" and "Fee rules", the old entries are gone; Cases tabs; `referral-claims` reads hire reports under "Cases" | PASS. "Home: attention queue first" is not asserted (no stable copy to target) |
| 9 | Lists | `navigation.spec.ts`: candidate filters apply on change with no Apply button (`q`, `status` in the URL); candidates, jobs, referrals, commissions and notifications have no overflow at 375px | PASS. Pagination and referral/commission search were not exercised (they need more than one page of data) |

## Application bugs

### QA-UX-E2E-01 · Major (data integrity of consent evidence) · **backend** · pre-existing, not introduced by the UX change
**What happens:** a candidate who only edits their headline on `/candidate/[token]` gets consent evidence that says `Candidate updated: headline, work_arrangements.`
- **Expected:** `Candidate updated: headline.`
- **Cause:** `respond_candidate_request` rebuilds the array with `array(select distinct x::public.work_arrangement …)`. `DISTINCT` returns hash order. The before/after jsonb compare is order-sensitive, so an untouched `["hybrid","remote"]` becomes `{remote,hybrid}` and counts as changed. The stored order changes as well. Location: `supabase/migrations/20261116001300_partner_restriction.sql:478-479` (rebuild) and `:504-505` (diff). Other `distinct` arrays in the same function (`relocation_destinations`, `work_authorization`) are probably affected the same way.
- **Repro (local DB, read-only):**

  ```sql
  select to_jsonb(array['hybrid','remote']::public.work_arrangement[])
    is distinct from to_jsonb(array(select distinct x::public.work_arrangement
      from jsonb_array_elements_text('["remote","hybrid"]'::jsonb) x));
  ```

  returns `t`. In E2E: `candidate-confirmation-integrity.spec.ts` "QA-UX-E2E-01" (`test.fail`). Remove the `.fail` once fixed.
- **Fix hint:** compare order-insensitively (sorted arrays), or keep the input order when deduplicating.

### QA-UX-E2E-02 · Minor · **frontend** · onboarding errors are stale and noisy
- **Steps:** on `/onboarding`, tick both boxes and click "Create organization" with an empty name.
- **Actual:**
  - "Enter your organization name" appears, and so does a second error, "3–48 characters…", on the Workspace URL. The URL is derived from the empty name, so the user never typed anything wrong there.
  - The derived fields also pop open.
  - Both messages stay visible after the user types a valid name, until the next submit. The same staleness happens after a "URL taken" error.
- **Expected:** only the name error, and each error clears when its field changes.
- **Location:** `src/features/organizations/components/onboarding-form.tsx:57-60` (`showFieldErrors` opens the derived fields on any slug error) and `:85` (client-side errors are only reset on the next create). The spec avoids asserting the stale state.

### QA-UX-E2E-03 · Minor · **frontend** · `/admin/rules` scrolls horizontally at 375px (en 95px, fr 139px, pt 156px)
- **Actual:** the history cards stack, but the hidden header row of the `stackOnMobile` table (`th "Status"`) still sets the width. The sticky page header widens with it, and a grey strip shows on the right.
- **Location:** `src/app/admin/rules/page.tsx:56` (`<Table … stackOnMobile className="sm:min-w-[560px]">`) and the `stackOnMobile` handling in `src/components/ui/table.tsx`. Found by the spot-check; no spec asserts it yet.

### QA-UX-E2E-04 · Minor · **frontend** · `/admin/evidence` (and the other Cases tabs) scroll 8px in pt at 375px
- **Actual:** the Cases tab list (`ul.min-w-max`, "Comprovantes de pagamento · Disputas · Relatos de contratação") pushes the document wider, even though the `nav` has `overflow-x-auto`.
- **Location:** `src/features/admin/components/cases-header.tsx:26-27`. The negative margin plus padding on the scroller likely leaks.

### Design note for the PM (not a bug, product call): QA-UX-E2E-05 · design
On a referral the sourcing side has just submitted (status "Sent"), the one primary button in the next-step bar is **"Report a hire"** ("Your turn · You can report a hire until …"). Report-a-hire is a dispute tool. Making it the single highlighted next step right after submitting may push recruiters toward filing reports. Confirm this is intended, or make the primary empty or neutral here. Screenshot: `pt-src_referral_menu.png` (scratchpad, see below).

## 375px / fr / pt spot-check
Checked at 375px in en, fr and pt, in an isolated browser session against the local build. Each screen was scanned for overflow, raw i18n keys, and a list of English strings leaking into fr/pt.
- **Screens:** onboarding; overview; candidates list and new (collapsed and manual); jobs list and new (terms opened); referral detail on both sides with the More actions menu open; composer; settings compliance and team; referrals; commissions; notifications; candidate public page (summary and edit); admin overview, evidence, disputes, hire reports and rules.
- **Findings:**
  - Horizontal overflow only on QA-UX-E2E-03 and -04.
  - No raw keys and no listed English strings in fr or pt.
  - Cosmetic, below bug threshold: the derived workspace URL on onboarding breaks mid-word at 375px ("worksp ace/…"). The referral header subline is cut off at the edge in pt ("· 18 de no").
- Screenshots: `/private/tmp/claude-501/-Users-naortartarotti--claude-spares-spare-j3qWOj/a8a15630-17d4-41d6-91a8-b09e9fe236cb/scratchpad/shots/` (the scratchpad may be cleared).

## Test files changed (tests only)
- `tests/e2e/support.ts`: new helpers `chooseMoreAction`, `expectActionUnavailable` (no button and no menu item), `expectMoreAction`, `addTags`.
- `tests/e2e/onboarding.spec.ts`: rewritten for the one-screen flow.
- `tests/e2e/network-rules-qa.spec.ts`: onboarding locale test rewritten; new gate language-switch test (AC-17).
- `tests/e2e/duplicate-presentation.spec.ts`: More actions; new Decline-chips / Withdraw-menu test.
- `tests/e2e/candidate-confirmation-integrity.spec.ts`:
  - Resend is in the menu while the link is live.
  - Merged flashes.
  - "Edit my details" step on the candidate page.
  - Primary class is `bg-button-primary` (design tokens).
  - QA-UX-E2E-01 `test.fail`.
- `tests/e2e/job-terms-card.spec.ts`: More requirements, tag inputs, prefilled and collapsed terms on the second job, attestation never pre-ticked.
- `tests/e2e/referral-claims-two-sided-hire.spec.ts`: admin "Cases" heading and tab; menu-aware absence checks; optional acceptance date.
- `tests/e2e/journey.spec.ts`: composer sticky bar, "Show full terms" and "Change legal basis"; hire dialog has no "unknown" checkbox.
- New: `tests/e2e/simplified-journey.spec.ts` (main simplified path) and `tests/e2e/navigation.spec.ts`.

## Commands run (real results)

| Command | Result |
|---|---|
| `next build` (scratch copy, local env) | exit 0 (twice: initial build and rebuild after the concurrent app edits) |
| `npx playwright test` baseline, before any change (E2E_BASE_URL=:3117, capture dir, server log) | **27 passed, 6 failed, 23 did not run** (5.9m). Failed: N9 happy path (flash `Referral created. We emailed…` not found), N1 objection (`File objection` button not found), N2 #1 (timeout filling `#salaryMin`, now hidden), network-rules-qa onboarding (`Workspace URL` not found), onboarding (`Continue` not found), N3 admin uphold (heading `Hire reports` not found). All caused by the redesign, none were app bugs |
| Intermediate runs (per spec) | New finding: N9 evidence `Candidate updated: headline, work_arrangements.` (QA-UX-E2E-01) |
| `npx eslint tests/e2e` | exit 0 |
| `npx tsc --noEmit -p .` | exit 0 |
| `npx playwright test` final, full suite, rebuilt app | **67 passed (3.8m)**, including the expected failure QA-UX-E2E-01 |
| Spot-check script (scratchpad, 375px × en/fr/pt) | 1 passed; findings listed above |

## Not run / not covered
- `npm run lint` / `npm run typecheck` / `npm test` / `npm run test:integration` for the whole repo are the other QA engineer's scope. I ran ESLint on `tests/e2e` and plain `tsc --noEmit`. I skipped `next typegen` so `.next` was never written.
- Not exercised in E2E:
  - pagination and referral/commission search (need more than one page of data);
  - "Home attention queue first";
  - single-role-as-text in the hire dialog (no fixture with one possible role);
  - DOCX import attach (PDF only);
  - dark mode;
  - keyboard-only navigation beyond the focus checks in the specs.
