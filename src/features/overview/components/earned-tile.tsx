import Link from "next/link";
import { CircleDollarSign } from "lucide-react";
import { getFormatter, getT } from "@/i18n/server";
import type { OverviewData } from "../data";

/** The dashboard's one headline number: confirmed commission earned (projected as a hint). Same pastel tile as KpiTile. */
export async function EarnedTile({ base, data }: { base: string; data: OverviewData }) {
  const [t, f] = await Promise.all([getT("overview"), getFormatter()]);
  const { earned, projected, currency } = data.stats;
  return (
    <Link
      href={`${base}/commissions`}
      className="flex h-full items-center gap-3 rounded-3xl bg-tile-green px-5 py-4 text-tile-foreground transition-transform hover:-translate-y-0.5 focus-visible:outline-2 lg:flex-col lg:items-start lg:justify-between lg:p-6"
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-tile-icon text-tile-icon-foreground lg:order-first" aria-hidden>
        <CircleDollarSign className="size-4" />
      </span>
      <span className="min-w-0 flex-1 lg:flex-none">
        <span className="block truncate text-sm font-medium">{t("stats.earned")}</span>
        <span className="mt-0.5 block text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl lg:mt-2">{f.money(earned, currency, { whole: true })}</span>
        {projected > 0 ? <span className="mt-1 block text-xs font-medium opacity-70">{t("stats.earnedProjected", { amount: f.money(projected, currency, { whole: true }) })}</span> : null}
      </span>
    </Link>
  );
}
