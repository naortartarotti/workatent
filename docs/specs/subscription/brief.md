# Subscription, one plan (pivot phase 4)

Status: in progress (BUILD) · Slug: `subscription` · Source: `docs/product/pivot-assinatura.md` §Fase 4

## Decisions taken (defaults until the founder sets prices)
- One plan per organization, billed by Stripe Billing.
- Price, currency and interval live in Stripe: the app reads `STRIPE_PRICE_ID`.
- Trial: 14 days, configurable with `SUBSCRIPTION_TRIAL_DAYS`, granted to every org at creation and to existing orgs at migration time.
- No seat limit in v1.
- Without Stripe env vars (local/dev), billing is "off": every org is treated as active and the billing page says billing isn't configured.

## Business rules
- **BR-1** `organizations` gets:
  - `subscription_status` (`trialing`, `active`, `past_due`, `canceled`, `none`);
  - `trial_ends_at`, `current_period_end`;
  - `stripe_customer_id`, `stripe_subscription_id`.

  These are written only by the service role (webhook / admin), never by members.
- **BR-2** An org has **network access** when its status is `trialing` (and not expired), `active`, or `past_due` within a 7-day grace period, or when billing is off, or when a platform admin granted free months (`complimentary_until`).
- **BR-3** Network actions need network access, enforced in the DB (helper `app.org_has_network_access(org)`) in the RPCs and policies for:
  - opening a job to partners;
  - submitting a referral to a partner;
  - viewing a partner match's details.

  The UI shows a paywall card linking to billing.
- **BR-3b** Without network access, these stay free:
  - adding and importing candidates;
  - jobs;
  - internal matching and the Matches scope `mine`;
  - the internal shortlist;
  - managing existing referrals (already-sent ones keep working, so as not to strand partners).
- **BR-4** Settings › Billing (org admins only):
  - plan name, status, trial end or next billing date;
  - "Subscribe" (Stripe Checkout, subscription mode, `STRIPE_PRICE_ID`, customer reused);
  - "Manage billing" (Stripe Customer Portal).

  Server actions create the sessions; no card data touches the app.
- **BR-5** Webhook route `/api/stripe/webhook`:
  - verifies the signature (`STRIPE_WEBHOOK_SECRET`);
  - handles `checkout.session.completed`, `customer.subscription.created/updated/deleted` and `invoice.payment_failed`;
  - updates the org through the service role;
  - is idempotent (store processed event ids).
- **BR-6** Admin (`/admin`):
  - a subscription status column per org;
  - a "grant complimentary access until {date}" action for founding members.
- **BR-7** Marketing: a pricing section on the landing ("One plan", features, "Start your 14-day trial").
  - The price is read from env `NEXT_PUBLIC_PLAN_PRICE_LABEL` (e.g. "CA$99 / month"). When it's unset, show "Contact us for pricing".
- **BR-8** Banner in the workspace when trial ends in ≤ 3 days, past_due, or canceled (org admins see the action).
- **BR-9** `.env.example` and `docs/ops` document the Stripe variables. Use the `stripe` npm package (server only).

## Acceptance criteria
- **AC-1** With billing off, everything works as before.
- **AC-2** With billing on and an expired trial:
  - opening a job to partners and submitting a referral are refused by the DB, and the UI shows the paywall;
  - internal matching still works.
- **AC-3** Checkout → webhook → status `active` → network actions allowed.
- **AC-4** Admin grants complimentary access, and the org regains network access.
- **AC-5** Lint and typecheck pass. The DB types are regenerated. New RPCs are in the api-surface allow-list.
