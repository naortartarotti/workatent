"use client";

import Link from "next/link";
import { Check, ChevronDown } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export type LinkMenuItem = { key: string; label: string; href: string };

/**
 * A filter menu showing its current value ("Best fit ▾") whose options are links built on the server. Picking one
 * navigates; the current value lives in the URL, so the page stays a Server Component.
 */
export function LinkMenu({ label, items, current, align = "start", className }: { label: string; items: LinkMenuItem[]; current: string; align?: "start" | "end"; className?: string }) {
  const active = items.find((i) => i.key === current) ?? items[0];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        // The label is spoken, not shown: the value ("Best fit", "By job") already says what it is.
        aria-label={`${label}: ${active?.label ?? ""}`}
        className={cn(
          "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-sm whitespace-nowrap transition-colors hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/30 focus-visible:outline-none sm:min-h-9",
          className,
        )}
      >
        <span className="font-medium">{active?.label}</span>
        <ChevronDown className="size-4 text-muted-foreground" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} className="min-w-48">
        {items.map((i) => (
          <DropdownMenuItem key={i.key} asChild>
            <Link href={i.href} scroll={false} aria-current={i.key === current ? "true" : undefined}>
              <Check className={cn("size-4", i.key === current ? "opacity-100" : "opacity-0")} aria-hidden />
              {i.label}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
