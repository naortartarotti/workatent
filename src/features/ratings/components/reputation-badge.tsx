"use client";

import { Star } from "lucide-react";
import { useFormatter, useT } from "@/i18n/client";
import { cn } from "@/lib/utils";
import type { OrgReputationSummary } from "../queries";

/**
 * Compact reputation: "★ 4.6 (12)", or "New to the network" while the org has fewer than 3 revealed
 * ratings (BR-6). Presentational; render it from server or client components with a summary from
 * `getOrgReputationSummaries` (null = no summary → "New to the network").
 */
export function ReputationBadge({ summary, size = "md", className }: { summary: OrgReputationSummary | null | undefined; size?: "sm" | "md"; className?: string }) {
  const t = useT("ratings");
  const f = useFormatter();
  const avg = summary?.avg_stars ?? null;
  const base = cn("inline-flex items-center gap-1 rounded-full whitespace-nowrap", size === "sm" ? "text-xs" : "text-sm", className);
  if (avg === null || !summary) {
    return <span className={cn(base, "text-muted-foreground")}>{t("badge.new")}</span>;
  }
  const shown = f.number(Math.round(avg * 10) / 10);
  return (
    <span className={cn(base, "font-medium text-foreground")}>
      <Star className={cn(size === "sm" ? "size-3.5" : "size-4", "fill-warning text-warning")} aria-hidden />
      <span aria-hidden className="tabular-nums">{shown}</span>
      <span aria-hidden className="font-normal text-muted-foreground tabular-nums">{t("badge.count", { count: summary.rating_count })}</span>
      <span className="sr-only">{t("badge.label", { avg: shown, count: summary.rating_count })}</span>
    </span>
  );
}
