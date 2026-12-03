import { cn } from "@/lib/utils";

/** Wordmark only. `compact` is a slightly smaller size for tight bars (mobile, versions shell). */
export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center font-semibold tracking-tight",
        compact ? "text-base" : "text-lg",
        className,
      )}
    >
      Workatent
    </span>
  );
}
