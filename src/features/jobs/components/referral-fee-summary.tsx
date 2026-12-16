import { getFormatter, getT } from "@/i18n/server";

/** referral-fee-pivot BR-2: the job's referral fee and conditions, as partners read them. */
export async function ReferralFeeSummary({ feeMinor, currency, terms, updatedAt }: { feeMinor: number; currency: string; terms: string | null; updatedAt: string | null }) {
  const [t, f] = await Promise.all([getT("jobs"), getFormatter()]);
  return (
    <div className="grid gap-3">
      <p className="text-2xl font-semibold tracking-tight tabular-nums">{f.money(feeMinor, currency, { whole: feeMinor % 100 === 0 })}</p>
      <div className="grid gap-1 rounded-2xl bg-muted/40 p-3">
        <p className="text-xs font-medium text-muted-foreground">{t("fee.terms")}</p>
        <p className="text-sm whitespace-pre-line [overflow-wrap:anywhere]">{terms?.trim() ? terms : t("fee.noTerms")}</p>
      </div>
      <p className="text-xs text-muted-foreground">{updatedAt ? t("fee.updatedLine", { date: f.date(updatedAt) }) : t("fee.directLine")}</p>
    </div>
  );
}
