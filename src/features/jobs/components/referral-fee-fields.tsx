"use client";

import { useState } from "react";
import { HandCoins, Info } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/shared/form-field";
import { NativeSelect } from "@/components/shared/native-select";
import { Panel } from "@/components/shared/card";
import { REFERRAL_FEE_CURRENCIES, REFERRAL_FEE_TERMS_MAX } from "@/lib/money/referral-fee";
import { useFormatter, useT } from "@/i18n/client";

/** What the "Referral fee" block needs from the server (new job: the org's latest fee as a prefill). */
export type ReferralFeeFormContext = {
  /** Major-unit amount string ("5000"), currency and conditions to start from. */
  defaults: { amount: string; currency: string; terms: string } | null;
  /** Referrals already sent on this job: they keep the fee they were sent under (BR-3). */
  referralCount: number;
  /** When the fee was last changed (null = never changed since first set). */
  updatedAt: string | null;
};

type Errors = Record<string, string[] | undefined> | undefined;

/**
 * referral-fee-pivot BR-2: the fixed amount this organization pays the partner whose candidate is hired, paid
 * directly between the two recruiters. Rendered (and posted) only while the job is open to partners.
 */
export function ReferralFeeFields({ ctx, errors, fallbackCurrency }: { ctx: ReferralFeeFormContext; errors: Errors; fallbackCurrency: string }) {
  const t = useT("jobs");
  const f = useFormatter();
  const d = ctx.defaults;
  const initialCurrency = d?.currency ?? ((REFERRAL_FEE_CURRENCIES as readonly string[]).includes(fallbackCurrency) ? fallbackCurrency : "CAD");
  const [currency, setCurrency] = useState(initialCurrency);
  const [terms, setTerms] = useState(d?.terms ?? "");

  return (
    <Panel id="terms" className="grid scroll-mt-24 gap-5 p-6">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-tile-green text-tile-foreground" aria-hidden>
          <HandCoins className="size-5" />
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-semibold">{t("fee.title")}</h2>
          <p className="mt-0.5 text-sm text-pretty text-muted-foreground">{t("fee.hint")}</p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_9rem]">
        <FormField id="referralFee" label={t("fee.amount")} error={errors?.referralFee} required>
          <Input
            id="referralFee"
            name="referralFee"
            inputMode="decimal"
            autoComplete="off"
            defaultValue={d?.amount ?? ""}
            placeholder="5000"
            aria-invalid={errors?.referralFee ? true : undefined}
            aria-describedby={errors?.referralFee ? "referralFee-error" : undefined}
          />
        </FormField>
        <FormField id="referralFeeCurrency" label={t("fee.currency")} error={errors?.referralFeeCurrency} required>
          <NativeSelect id="referralFeeCurrency" name="referralFeeCurrency" value={currency} onChange={(e) => setCurrency(e.target.value)} aria-invalid={errors?.referralFeeCurrency ? true : undefined}>
            {REFERRAL_FEE_CURRENCIES.map((c) => <option key={c}>{c}</option>)}
          </NativeSelect>
        </FormField>
      </div>
      <FormField
        id="referralFeeTerms"
        label={t("fee.terms")}
        hint={`${t("fee.termsHint")} ${f.number(terms.length)}/${f.number(REFERRAL_FEE_TERMS_MAX)}`}
        error={errors?.referralFeeTerms}
      >
        <Textarea
          id="referralFeeTerms"
          name="referralFeeTerms"
          rows={3}
          maxLength={REFERRAL_FEE_TERMS_MAX}
          value={terms}
          onChange={(e) => setTerms(e.target.value)}
          placeholder={t("fee.termsPlaceholder")}
          aria-invalid={errors?.referralFeeTerms ? true : undefined}
        />
      </FormField>
      {ctx.referralCount > 0 ? (
        <p className="flex items-start gap-2 rounded-2xl bg-muted/50 px-3 py-2.5 text-xs text-pretty text-muted-foreground">
          <Info className="mt-px size-3.5 shrink-0" aria-hidden />
          {t("fee.existingReferrals", { count: ctx.referralCount })}
        </p>
      ) : null}
    </Panel>
  );
}
