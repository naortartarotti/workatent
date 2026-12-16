"use client";

import { cn } from "@/lib/utils";
import { useT } from "@/i18n/client";
import type { ScoreBand } from "../domain/engine";

/** The band comes from the server (`scoreBand`), so the color always agrees with the band label. */
const TONE: Record<ScoreBand, string> = {
  strong: "bg-success-soft text-success",
  potential: "bg-attention-soft text-attention",
  low: "bg-danger-soft text-danger",
};

const SIZES = {
  sm: "size-10 rounded-xl text-sm",
  md: "size-11 rounded-xl text-sm",
  lg: "size-12 rounded-2xl text-base",
  xl: "size-14 rounded-2xl text-lg",
  "2xl": "size-16 rounded-2xl text-xl",
} as const;

export type MatchScoreSize = keyof typeof SIZES;

/**
 * Indicative compatibility score (0–100) in a soft-tinted square. Used wherever a match, referral or
 * candidate fit is listed. Labelled as an approximation for screen readers.
 */
export function MatchScore({ score, band, size = "md", className }: { score: number; band: ScoreBand; size?: MatchScoreSize; className?: string }) {
  const t = useT("opportunities");
  return (
    <span
      role="img"
      aria-label={t("score.label", { score })}
      className={cn("grid shrink-0 place-items-center font-semibold tabular-nums leading-none", SIZES[size], TONE[band], className)}
    >
      <span aria-hidden>{score}</span>
    </span>
  );
}
