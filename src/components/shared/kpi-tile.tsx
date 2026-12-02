import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";

/**
 * Prefer the meaning tones (money, inbound, outbound, brand, neutral) in new UI so a tile color says the
 * same thing on every screen; see the "Meaning, not hue" tokens in globals.css. Hue tones are legacy.
 */
const TONES = {
  money: "bg-tile-money",
  inbound: "bg-tile-inbound",
  outbound: "bg-tile-outbound",
  brand: "bg-tile-brand",
  neutral: "bg-muted",
  yellow: "bg-tile-yellow",
  blue: "bg-tile-blue",
  lilac: "bg-tile-lilac",
  green: "bg-tile-green",
} as const;

/**
 * The one tile for a labelled number. `size="default"`: the big pastel dashboard tile (tone + icon).
 * `size="compact"`: the small muted label/value tile used 3–4 in a row (match panel, agreement split,
 * commissions summary); there `hint` becomes a tooltip, `valueTone` colours the value and `wrap` lets a
 * text value wrap instead of truncating. `StatTile` is the compact size under its old name.
 */
export function KpiTile({
  label,
  value,
  hint,
  tone = "neutral",
  icon: Icon,
  href,
  valueClassName,
  size = "default",
  valueTone,
  wrap = false,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: keyof typeof TONES;
  icon?: LucideIcon;
  href?: string;
  /** Overrides the value's type size, e.g. for a text value that must wrap in a narrow tile. */
  valueClassName?: string;
  size?: "default" | "compact";
  /** Compact size: colour the value (e.g. a confirmed amount). */
  valueTone?: "success";
  /** Compact size: let a text value wrap instead of truncating. */
  wrap?: boolean;
}) {
  if (size === "compact") {
    return (
      <div className="min-w-0 rounded-2xl bg-muted/60 px-3 py-2.5" title={hint}>
        <p className="truncate text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className={cn("mt-0.5 text-[15px] font-semibold tabular-nums", wrap ? "text-pretty break-words" : "truncate", valueTone === "success" && "text-success", valueClassName)}>{value}</p>
      </div>
    );
  }
  const body = (
    <div className={cn("flex h-full min-h-40 flex-col justify-between rounded-3xl p-6 text-tile-foreground transition-transform", TONES[tone], href && "hover:-translate-y-0.5")}>
      <div>
        <p className="text-[15px] font-medium">{label}</p>
        {hint ? <p className="mt-0.5 text-xs opacity-70">{hint}</p> : null}
      </div>
      <div className="flex items-end justify-between gap-3">
        <p className={cn("min-w-0 text-4xl font-semibold tracking-tight tabular-nums", valueClassName)}>{value}</p>
        {Icon ? (
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-tile-icon text-tile-icon-foreground " aria-hidden>
            <Icon className="size-5" />
          </span>
        ) : null}
      </div>
    </div>
  );
  return href ? (
    <Link href={href} className="block rounded-3xl focus-visible:outline-2">
      {body}
    </Link>
  ) : (
    body
  );
}
