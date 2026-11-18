"use client";

import { useId, useState } from "react";
import { useFormatter, useT } from "@/i18n/client";
import { cn } from "@/lib/utils";

const CURRENCIES = ["CAD", "USD", "BRL"] as const;
/** The default split shown everywhere on the site (configurable per collaboration in the product). */
const SPLIT = { source: 45, job: 45, platform: 10 } as const;

/** Interactive split calculator. Pure arithmetic in whole currency units, nothing is stored. */
export function SplitCalculator() {
  const t = useT("landing");
  const fmt = useFormatter();
  const id = useId();
  const [salary, setSalary] = useState("100000");
  const [feePct, setFeePct] = useState("20");
  const [currency, setCurrency] = useState<(typeof CURRENCIES)[number]>("CAD");

  const salaryN = Math.max(0, Math.min(10_000_000, Number(salary.replace(/[^\d.]/g, "")) || 0));
  const feeN = Math.max(0, Math.min(100, Number(feePct.replace(",", ".")) || 0));
  const fee = Math.round(salaryN * feeN) / 100;
  const share = (pct: number) => Math.round(fee * pct) / 100;
  const money = (v: number) => fmt.money(Math.round(v * 100), currency, { whole: true });

  const rows = [
    { key: "source" as const, pct: SPLIT.source, tone: "bg-tile-yellow text-tile-foreground" },
    { key: "job" as const, pct: SPLIT.job, tone: "bg-tile-blue text-tile-foreground" },
    { key: "platform" as const, pct: SPLIT.platform, tone: "bg-primary text-primary-foreground" },
  ];

  const field = "h-12 w-full rounded-xl border border-field-border bg-field px-4 text-base outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <form className="grid content-start gap-5 rounded-[2rem] border border-card-border bg-card p-7 shadow-card sm:p-9 lg:col-span-2" onSubmit={(e) => e.preventDefault()}>
        <div className="grid gap-2">
          <label htmlFor={`${id}-salary`} className="text-sm font-medium">{t("calculator.salary")}</label>
          <input id={`${id}-salary`} inputMode="numeric" className={field} value={salary} onChange={(e) => setSalary(e.target.value)} />
        </div>
        <div className="grid gap-2">
          <label htmlFor={`${id}-fee`} className="text-sm font-medium">{t("calculator.feePct")}</label>
          <input id={`${id}-fee`} inputMode="decimal" className={field} value={feePct} onChange={(e) => setFeePct(e.target.value)} />
        </div>
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm font-medium">{t("calculator.currency")}</legend>
          <div className="flex gap-2">
            {CURRENCIES.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={currency === c}
                onClick={() => setCurrency(c)}
                className="h-10 flex-1 rounded-full border border-border text-sm font-medium transition-colors hover:bg-accent aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
              >
                {c}
              </button>
            ))}
          </div>
        </fieldset>
      </form>

      <div className="grid content-start gap-4 lg:col-span-3" aria-live="polite">
        <div className="rounded-[2rem] border border-card-border bg-card p-7 shadow-card sm:p-9">
          <p className="text-sm font-medium text-muted-foreground">{t("calculator.fee")}</p>
          <p className="mt-2 text-[clamp(2.5rem,6vw,4rem)] leading-none font-semibold tracking-[-0.05em] tabular-nums">{money(fee)}</p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-3">
          {rows.map((r) => (
            <li key={r.key} className={cn("flex min-h-40 flex-col justify-between rounded-[1.75rem] p-6", r.tone)}>
              <p className="text-sm font-medium opacity-80">{t(`commissions.split.${r.key}`)} · {r.pct}%</p>
              <p className="mt-6 text-2xl font-semibold tracking-tight tabular-nums">{money(share(r.pct))}</p>
            </li>
          ))}
        </ul>
        <p className="text-sm text-muted-foreground">{t("calculator.note")}</p>
      </div>
    </div>
  );
}
