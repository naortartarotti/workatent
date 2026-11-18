import type { ReactNode } from "react";
import { StickyHeader } from "@/components/layout/sticky-header";

/**
 * The page's header bar: title + description on the left, page actions on the right. Sticky on every screen. Render it as the FIRST child of the page.
 * Actions render once: beside the title from `sm` up, on their own row below it on phones.
 */
export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
  leading,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  /** Small line above the title (e.g. "Sent to Acme · Nov 8"). */
  eyebrow?: ReactNode;
  /** Element before the title, e.g. an avatar. */
  leading?: ReactNode;
  /** @deprecated Ignored: the notifications bell lives in the workspace shell now. */
  showBell?: boolean;
}) {
  return (
    <StickyHeader>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        {leading}
        <div className="min-w-0 flex-1">
          {eyebrow ? <p className="truncate text-sm text-muted-foreground">{eyebrow}</p> : null}
          <h1 className="truncate text-xl font-semibold tracking-tight sm:text-2xl">{title}</h1>
          {description ? <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground text-pretty sm:text-[15px]">{description}</p> : null}
        </div>
        {actions ? <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:shrink-0 sm:justify-end">{actions}</div> : null}
      </div>
    </StickyHeader>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    // Wraps: a long action (fr/pt button or status pill) drops below the title instead of widening the page (AC-62).
    <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
      <h2 className="min-w-0 text-lg font-semibold tracking-tight">{children}</h2>
      {action}
    </div>
  );
}
