"use client";

import { useRef, type KeyboardEvent } from "react";
import { Star } from "lucide-react";
import { useFormatter, useT } from "@/i18n/client";
import { cn } from "@/lib/utils";

const SIZES = { sm: "size-3.5", md: "size-4", lg: "size-7" } as const;

/** Read-only 1–5 stars (partial stars round to the nearest half visually; the label carries the exact value). */
export function StarDisplay({ value, size = "md", className }: { value: number; size?: keyof typeof SIZES; className?: string }) {
  const t = useT("ratings");
  const f = useFormatter();
  const rounded = Math.round(value * 2) / 2;
  return (
    <span role="img" aria-label={t("stars.value", { value: f.number(Math.round(value * 10) / 10) })} className={cn("inline-flex items-center gap-0.5", className)}>
      {[1, 2, 3, 4, 5].map((i) => {
        const full = rounded >= i;
        const half = !full && rounded >= i - 0.5;
        return (
          <span key={i} className="relative inline-flex" aria-hidden>
            <Star className={cn(SIZES[size], "text-muted-foreground/40")} />
            {full || half ? (
              <span className={cn("absolute inset-0 overflow-hidden", half && "w-1/2")}>
                <Star className={cn(SIZES[size], "fill-warning text-warning")} />
              </span>
            ) : null}
          </span>
        );
      })}
    </span>
  );
}

/**
 * 1–5 star picker. Radio-group semantics: one tab stop, arrow keys / Home / End move and select,
 * each star announces "{n} stars" and its checked state.
 */
export function StarInput({ value, onChange, labelledBy, describedBy, invalid, disabled }: { value: number; onChange: (v: number) => void; labelledBy?: string; describedBy?: string; invalid?: boolean; disabled?: boolean }) {
  const t = useT("ratings");
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const select = (v: number) => {
    const next = Math.min(5, Math.max(1, v));
    onChange(next);
    refs.current[next - 1]?.focus();
  };
  const onKey = (e: KeyboardEvent) => {
    const current = value || 0;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") select(current + 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") select(Math.max(1, current - 1));
    else if (e.key === "Home") select(1);
    else if (e.key === "End") select(5);
    else return;
    e.preventDefault();
  };
  return (
    <div role="radiogroup" aria-labelledby={labelledBy} aria-label={labelledBy ? undefined : t("stars.input")} aria-describedby={describedBy} aria-invalid={invalid || undefined} aria-required className="flex items-center gap-1" onKeyDown={onKey}>
      {[1, 2, 3, 4, 5].map((i) => {
        const on = value >= i;
        const checked = value === i;
        return (
          <button
            key={i}
            ref={(el) => {
              refs.current[i - 1] = el;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={t("stars.option", { count: i })}
            tabIndex={checked || (!value && i === 1) ? 0 : -1}
            disabled={disabled}
            onClick={() => onChange(i)}
            className="grid size-11 place-items-center rounded-xl transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50 sm:size-10"
          >
            <Star className={cn("size-7", on ? "fill-warning text-warning" : "text-muted-foreground/50")} aria-hidden />
          </button>
        );
      })}
    </div>
  );
}
