"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { BadgeCheck, EyeOff, Sparkles } from "lucide-react";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { ScoreBadge } from "./score-badge";

/** Example matches across the pilot niches (software & data, finance, bilingual roles…). */
const ITEMS = [
  { key: "a", score: 92 },
  { key: "b", score: 86 },
  { key: "c", score: 81 },
  { key: "d", score: 88 },
  { key: "e", score: 79 },
] as const;
const REASONS = ["skills", "seniority", "location"] as const;
const INTERVAL = 3200;

/** Where a card sits in the deck: 0 = front, 1–2 = peeking behind, the rest hidden behind those. */
const POSITIONS: CSSProperties[] = [
  { transform: "translateY(0) scale(1)", opacity: 1, zIndex: 30 },
  { transform: "translateY(-1.5rem) scale(0.94)", opacity: 0.7, zIndex: 20 },
  { transform: "translateY(-3rem) scale(0.88)", opacity: 0.4, zIndex: 10 },
];
const HIDDEN: CSSProperties = { transform: "translateY(-4rem) scale(0.82)", opacity: 0, zIndex: 0 };

/**
 * Hero visual: a deck of match cards that cycles through professions. Decorative (aria-hidden):
 * the same message is in the heading and subtitle. Stops cycling for reduced motion and while the
 * tab is hidden.
 */
export function HeroMatches() {
  const t = useT("landing");
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      if (!document.hidden) setIndex((i) => (i + 1) % ITEMS.length);
    }, INTERVAL);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div aria-hidden className="lp-hero-image relative mx-auto aspect-[4/5] w-full max-w-md overflow-hidden rounded-[2.75rem] bg-gradient-to-br from-tile-yellow via-tile-lilac to-tile-blue shadow-hero lg:max-w-none">
      <div className="absolute inset-x-0 top-0 flex items-center justify-between p-6 sm:p-7">
        <span className="inline-flex items-center gap-2 rounded-full bg-card/80 px-3 py-1.5 text-xs font-medium backdrop-blur">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60" />
            <span className="relative inline-flex size-2 rounded-full bg-success" />
          </span>
          {t("hero.loop.label")}
        </span>
        <span className="rounded-full bg-card/80 px-2.5 py-1 text-[11px] font-medium text-muted-foreground backdrop-blur">{t("illustrative")}</span>
      </div>

      <div className="absolute inset-x-5 top-1/2 -translate-y-[38%] sm:inset-x-8">
        <div className="relative h-[19rem]">
          {ITEMS.map((item, i) => {
            const pos = (i - index + ITEMS.length) % ITEMS.length;
            const front = pos === 0;
            return (
              <div
                key={item.key}
                className="absolute inset-x-0 top-0 origin-top rounded-[2rem] border border-card-border bg-card p-5 text-card-foreground shadow-float transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] sm:p-6"
                style={POSITIONS[pos] ?? HIDDEN}
              >
                <div className="flex items-center gap-4">
                  {/* Remount the ring on each turn so it draws again. */}
                  <ScoreBadge key={front ? `${item.key}-${index}` : item.key} score={item.score} delay={front ? 250 : 0} />
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-xs font-medium text-success">
                      <Sparkles className="size-3.5" /> {t("hero.card.matchLabel")}
                    </p>
                    <p className="line-clamp-2 leading-snug font-semibold tracking-tight">{t(`hero.loop.items.${item.key}.job`)}</p>
                  </div>
                </div>
                <div className="mt-5 flex items-center gap-3 rounded-2xl bg-muted/60 p-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-tile-lilac text-tile-foreground">
                    <EyeOff className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{t(`hero.loop.items.${item.key}.candidate`)}</p>
                    <p className="text-xs text-muted-foreground">{t("hero.loop.hidden")}</p>
                  </div>
                </div>
                <ul className="mt-4 flex flex-wrap gap-1.5">
                  {REASONS.map((r, ri) => (
                    <li
                      key={r}
                      className={cn("inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-1 text-xs font-medium text-success transition-all duration-500", front ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0")}
                      style={{ transitionDelay: front ? `${450 + ri * 120}ms` : "0ms" }}
                    >
                      <BadgeCheck className="size-3.5" /> {t(`matching.signals.${r}`)}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-7 flex justify-center gap-1.5">
        {ITEMS.map((item, i) => (
          <span key={item.key} className={cn("h-1.5 rounded-full bg-tile-foreground/25 transition-all duration-500", i === index ? "w-6 bg-tile-foreground/70" : "w-1.5")} />
        ))}
      </div>
    </div>
  );
}
