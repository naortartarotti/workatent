"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Long plain text clamped to a few lines, with a toggle that only appears when it actually overflows.
 * Pass `children` (e.g. MarkdownText) instead of `text` to clamp rich content by height.
 */
export function ExpandableText({
  text,
  children,
  moreLabel,
  lessLabel,
  lines = 6,
}: { moreLabel: string; lessLabel: string; lines?: number } & ({ text: string; children?: never } | { text?: never; children: ReactNode })) {
  const ref = useRef<HTMLDivElement & HTMLParagraphElement>(null);
  const [open, setOpen] = useState(false);
  const [overflows, setOverflows] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setOverflows(el.scrollHeight > el.clientHeight + 1);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div>
      {children !== undefined ? (
        <div
          ref={ref}
          className={cn("leading-relaxed", !open && "max-h-[calc(var(--lines)*1lh)] overflow-hidden")}
          style={{ "--lines": lines } as CSSProperties}
        >
          {children}
        </div>
      ) : (
        <p
          ref={ref}
          className={cn("text-[15px] leading-relaxed whitespace-pre-line text-muted-foreground", !open && "line-clamp-(--lines)")}
          style={{ "--lines": lines } as CSSProperties}
        >
          {text}
        </p>
      )}
      {overflows || open ? (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="mt-3 inline-flex items-center gap-1 rounded-full text-sm font-medium text-foreground underline-offset-4 hover:underline"
        >
          {open ? lessLabel : moreLabel}
          <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden />
        </button>
      ) : null}
    </div>
  );
}
