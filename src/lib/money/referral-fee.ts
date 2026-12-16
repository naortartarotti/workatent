/**
 * referral-fee-pivot (BR-2, BR-3, BR-7): the fixed amount a hiring recruiter pays the partner whose referral is
 * hired. Payment happens between the two recruiters, outside the platform. The database is the authority
 * (jobs/referrals CHECK constraints, save_job_referral_fee); these mirror it for forms and displays.
 */
import { formatMoney } from "./format";

export const REFERRAL_FEE_CURRENCIES = ["CAD", "USD", "EUR", "GBP", "BRL"] as const;
export type ReferralFeeCurrency = (typeof REFERRAL_FEE_CURRENCIES)[number];

/** Largest fee accepted, in minor units (same bound as the database). */
export const MAX_REFERRAL_FEE_MINOR = 1_000_000_000_000;
/** Free-text conditions ("paid 30 days after start…"), optional. */
export const REFERRAL_FEE_TERMS_MAX = 500;
/** BR-6: duplicate / prior-presentation protection is a fixed platform rule, no longer a job field. */
export const OWNERSHIP_WINDOW_MONTHS = 6;

export type ReferralFee = { feeMinor: number; currency: string; terms: string | null };

/** "CA$5,000" (whole units when the amount is round). "—" when there is no fee. */
export function formatReferralFee(feeMinor: number | null | undefined, currency: string | null | undefined, locale = "en-CA"): string {
  if (feeMinor === null || feeMinor === undefined || !currency) return "—";
  const whole = feeMinor % 100 === 0;
  return formatMoney(feeMinor, currency, locale, { whole });
}

/** Formats a referral fee ("CA$5,000"; cents only when present). Server- and client-safe. */
export function feeAmount(f: { money: (minor: number, currency: string, opts?: { whole?: boolean }) => string }, minor: number, currency: string) {
  return f.money(minor, currency, { whole: minor % 100 === 0 });
}
