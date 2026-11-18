import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/** Match score ring. The ring draws in once on mount (lp-ring); remount it to replay. */
export function ScoreBadge({ score, delay = 1100, className }: { score: number; delay?: number; className?: string }) {
  const r = 18;
  const c = 2 * Math.PI * r;
  return (
    <span className={cn("relative grid size-14 shrink-0 place-items-center", className)} aria-hidden>
      <svg viewBox="0 0 44 44" className="absolute inset-0 -rotate-90">
        <circle cx="22" cy="22" r={r} className="fill-none stroke-success/15" strokeWidth="4" />
        <circle
          cx="22"
          cy="22"
          r={r}
          className="lp-ring fill-none stroke-success"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={c}
          style={{ "--ring-c": c, "--ring-to": c * (1 - score / 100), animationDelay: `${delay}ms` } as CSSProperties}
        />
      </svg>
      <span className="text-sm font-semibold tabular-nums">{score}</span>
    </span>
  );
}
