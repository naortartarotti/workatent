import { cn } from "@/lib/utils";
import { Check, Clock, X, CircleDot, AlertTriangle, Minus, type LucideIcon } from "lucide-react";

export type Tone = "success" | "warning" | "danger" | "info" | "neutral";

const TONE: Record<Tone, { icon: LucideIcon; dot: string }> = {
  success: { icon: Check, dot: "bg-success text-status-icon" },
  warning: { icon: Clock, dot: "bg-warning text-status-icon" },
  danger: { icon: X, dot: "bg-danger text-status-icon" },
  info: { icon: CircleDot, dot: "bg-info text-status-icon" },
  neutral: { icon: Minus, dot: "bg-muted-foreground/70 text-status-icon" },
};

/**
 * Status indicator styled after the reference: icon in a filled circle + text label. Never color-only.
 * `wrap` lets a sentence-length label break onto several lines (the pill becomes a rounded box).
 */
export function StatusPill({
  tone,
  label,
  icon,
  className,
  wrap = false,
  size = "default",
  title,
}: {
  tone: Tone;
  label: string;
  icon?: LucideIcon;
  className?: string;
  wrap?: boolean;
  /** `sm`: compact pill for dense rows and cards (text-xs, smaller icon circle). */
  size?: "default" | "sm";
  /** Native tooltip, e.g. why the status is what it is. */
  title?: string;
}) {
  const t = TONE[tone];
  const Icon = icon ?? t.icon;
  return (
    <span
      title={title}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border border-border bg-card py-1 pr-3 pl-1 text-sm font-medium whitespace-nowrap",
        size === "sm" && "gap-1.5 py-0.5 pr-2.5 pl-0.5 text-xs",
        wrap && "max-w-full items-start rounded-2xl py-1.5 pl-1.5 whitespace-normal",
        className,
      )}
    >
      <span className={cn("grid shrink-0 place-items-center rounded-full", size === "sm" ? "size-4" : "size-5", t.dot)} aria-hidden>
        <Icon className={size === "sm" ? "size-2.5" : "size-3"} strokeWidth={3} />
      </span>
      {label}
    </span>
  );
}

export { AlertTriangle };
