"use client";

import { cn } from "@/lib/utils";
import { useT } from "@/i18n/client";
import { POTENTIAL_THRESHOLD, STRONG_THRESHOLD } from "../domain/engine";

// Same cut-offs the engine uses for Strong / Partial, so the color always agrees with the band label.
function tone(score: number) {
  if (score >= STRONG_THRESHOLD) return "bg-success-soft text-success";
  if (score >= POTENTIAL_THRESHOLD) return "bg-attention-soft text-attention";
  return "bg-danger-soft text-danger";
}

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
export function MatchScore({ score, size = "md", className }: { score: number; size?: MatchScoreSize; className?: string }) {
  const t = useT("opportunities");
  return (
    <span
      role="img"
      aria-label={t("score.label", { score })}
      className={cn("grid shrink-0 place-items-center font-semibold tabular-nums leading-none", SIZES[size], tone(score), className)}
    >
      <span aria-hidden>{score}</span>
    </span>
  );
}
