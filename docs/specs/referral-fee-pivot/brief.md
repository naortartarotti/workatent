# Referral fee instead of commission (pivot phase 1)

Status: in progress (BUILD) · Slug: `referral-fee-pivot` · Source: `docs/product/pivot-assinatura.md` §Fase 1

## Decisions taken (founder defaults)
Fixed amount only (no % of salary). Ownership / duplicate-protection window is a fixed platform rule of **6 months**. Old commission data is test-only: the UI and RPCs stop using it now, and tables are dropped in a later cleanup migration (not in this build).

## Business rules
- **BR-1** The platform takes no commission. Remove from the product:
  - the 45/45/10 split everywhere;
  - commission rules (admin);
  - the platform share;
  - remittance and invoice/payment evidence forms;
  - admin payment-evidence verification;
  - the ledger;
  - settlement mode;
  - the fee-pending flow;
  - deemed agreements;
  - the "earned" overview tile;
  - the Commissions nav item and pages (`/workspace/[orgSlug]/commissions*`);
  - the admin pages for rules, evidence and fee amendments.

  Marketing pages `product/commissions` and `resources/split-calculator` are removed (redirect to `/`).
- **BR-2** A job opened to partners needs a **referral fee**: `referral_fee_minor` (> 0), `referral_fee_currency` (CAD, USD, EUR, GBP or BRL) and optional `referral_fee_terms` (free text, ≤ 500 chars, e.g. when/how it is paid). These replace the terms card (fee basis, rate, minimum, search type, guarantee, payment terms, ownership months, direct-client attestation).
  - Opening still requires `active` + permanent contract + client name + member rules acceptance, as today, minus the terms card.
  - Replace `save_job_terms` with a simpler RPC (e.g. `save_job_referral_fee(p_job, p_open, p_fee_minor, p_currency, p_terms)`), keeping the `app.job_terms_rpc` guard pattern so the flag can't be flipped directly.
- **BR-3** On submit, the referral freezes `referral_fee_minor`, `referral_fee_currency` and `referral_fee_terms` (immutable afterwards). If the job's fee changes, the existing referrals keep theirs. Source orgs with live referrals on that job get an in-app notification "fee updated; your referrals keep the fee they were sent under". The submit screen shows the fee and terms, and the sender confirms them as part of submitting (one line next to the existing authorization checkbox: "I accept the referral fee and conditions above").
- **BR-4** No collaboration agreement. Accepting a referral no longer creates or needs an agreement, and accepted → interviewing → offer no longer require one (drop `requires_active_agreement` gating).
- **BR-5** Hire:
  - The job owner marks **Hired** (start date, optional note) from `offer`, or from any in-progress status. This sets the referral to `hired`. No placement, no fee computation, no invoice.
  - The source org can **Report a hire** on a referral that is not hired (a simple note + optional date). It notifies the job owner and is shown on the referral as "Hire reported by sourcing recruiter". No admin queue and no deadlines.
  - The N3 hire-report and dispute flow and the admin pages for hire reports are removed from the UI.
- **BR-6** Duplicate / prior-presentation protection (N1) stays, with a fixed 6-month ownership window (replacing the per-job `ownership_months`).
- **BR-7** The Matches screen sort "earnings" becomes "referral fee" (amount, then currency). Opportunity cards, the job match row, the referral pages and the pipeline cards show the fee (e.g. "CA$5,000 referral fee") instead of the split or estimated share.
- **BR-8** Copy: remove split/commission/platform-fee wording in en/fr/pt (app, emails, landing, FAQ, how-it-works, network rules summary in the UI). The landing promise becomes matching + trusted partners + subscription. Do not invent a price: write "one simple plan" and link to the pricing section that phase 4 adds.

## Acceptance criteria
- **AC-1** Opening a job to partners without a fee is refused. With fee + currency it opens.
- **AC-2** A partner sees the fee and terms on the match and submit screens. The referral stores them frozen.
- **AC-3** Changing the job fee leaves existing referrals' fee intact and notifies their source orgs.
- **AC-4** The flow submitted → accepted → interviewing → offer → hired works with no agreement step.
- **AC-5** No Commissions nav item, page, admin rule/evidence page, or split figure remains anywhere in the UI (grep "45/45", "split", "commission" in i18n and UI is clean except legacy migrations).
- **AC-6** The source org can report a hire, and the job owner sees it.
- **AC-7** Lint and typecheck pass. The DB types are regenerated.
