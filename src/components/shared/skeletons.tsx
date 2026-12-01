import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { getT } from "@/i18n/server";
import { Panel } from "./card";

/**
 * Building blocks for route `loading.tsx` files. Each one copies the box model (padding, borders, gaps,
 * line heights) of the real component it stands in for, so the page does not shift when data arrives.
 * Keep them in sync when the real component changes.
 */

/** The busy wrapper every loading.tsx renders. `className` is the page's own root grid. */
export async function LoadingRegion({ className, children }: { className?: string; children: ReactNode }) {
  const t = await getT("auth");
  return (
    <div className={className} aria-busy="true" aria-label={t("app.loading")}>
      {children}
    </div>
  );
}

/**
 * One line of text: `className` is the line box (its height = the text's line height, e.g. `h-5` for
 * text-sm), `bar` sizes the grey bar inside it (width; defaults to full). The line box has inline-size
 * containment so a fixed bar width (e.g. w-96) never widens the page on a phone: like real text, it
 * just takes the room it is given (max-w-full is part of the default bar).
 */
export function SkeletonText({ className, bar }: { className?: string; bar?: string }) {
  return (
    <div className={cn("flex h-5 items-center contain-inline-size", className)}>
      <Skeleton className={cn("h-[62%] w-full max-w-full rounded-md", bar)} />
    </div>
  );
}

/** Mirrors <PageHeader>: the sticky bar with title, optional eyebrow/description, leading element and actions. */
export function PageHeaderSkeleton({
  title = "w-56",
  description = "w-96",
  eyebrow,
  leading,
  actions = [],
}: {
  /** Width of the title bar. */
  title?: string;
  /** Width of the description bar; false for a header without description. */
  description?: string | false;
  /** Width of the eyebrow bar (line above the title). */
  eyebrow?: string;
  /** "icon" = round icon button (size-10), "avatar" = size-12 score ring / avatar. */
  leading?: "icon" | "avatar";
  /** Widths of the action buttons (h-10, rounded-full). */
  actions?: string[];
}) {
  return (
    <div className="sticky top-0 z-30 -mx-4 border-b border-border/60 bg-background/85 px-4 py-4 backdrop-blur-md sm:-mx-8 sm:px-8 lg:-mx-10 lg:px-10 lg:py-5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        {leading ? <Skeleton className={cn("shrink-0 rounded-full", leading === "icon" ? "size-10" : "size-12")} /> : null}
        <div className="min-w-0 flex-1">
          {eyebrow ? <SkeletonText bar={cn("max-w-full", eyebrow)} /> : null}
          <SkeletonText className="h-7 sm:h-8" bar={cn("max-w-full", title)} />
          {description ? <SkeletonText className="mt-0.5 sm:h-[22px]" bar={cn("max-w-full", description)} /> : null}
        </div>
        {actions.length ? (
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:shrink-0 sm:justify-end">
            {actions.map((w, i) => (
              <Skeleton key={i} className={cn("h-10 rounded-full", w)} />
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** Mirrors <SectionTitle> (text-lg heading, mb-3). */
export function SectionTitleSkeleton({ width = "w-40", action }: { width?: string; action?: string }) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
      <SkeletonText className={cn("h-7 max-w-full", width)} />
      {action ? <Skeleton className={cn("h-8 rounded-full", action)} /> : null}
    </div>
  );
}

/** Mirrors <SegmentedNav>: a pill track with one 36px segment per width. */
export function SegmentedNavSkeleton({ segments = ["w-20", "w-20"], className }: { segments?: string[]; className?: string }) {
  return (
    <div className={cn("-mx-1 overflow-hidden px-1", className)}>
      <div className="inline-flex min-w-max gap-1 rounded-full border border-border bg-card p-1">
        {segments.map((w, i) => (
          <Skeleton key={i} className={cn("h-9 rounded-full", w, i > 0 && "bg-muted")} />
        ))}
      </div>
    </div>
  );
}

/** Mirrors the settings tab row (<SettingsNav>): bordered pills, wraps. */
export function SettingsNavSkeleton({ items = ["w-28", "w-20", "w-28", "w-24"] }: { items?: string[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((w, i) => (
        <Skeleton key={i} className={cn("h-[38px] rounded-full", w)} />
      ))}
    </div>
  );
}

/** Mirrors the list pages' search form: search input, status select and Apply button. */
export function FilterBarSkeleton({ select = "sm:w-56", button = true }: { select?: string | false; button?: boolean }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <Skeleton className="h-10 flex-1 rounded-xl" />
      {select ? <Skeleton className={cn("h-10 rounded-xl", select)} /> : null}
      {button ? <Skeleton className="h-10 rounded-full sm:w-24" /> : null}
    </div>
  );
}

export type SkeletonColumn = {
  /** Width of the header label bar. */
  head: string;
  /** Width of the cell bar. */
  cell?: string;
  align?: "right";
  /** Cell content: plain line (default), avatar + two lines (size-10 / compact size-9), a two-line block, or a status pill. */
  kind?: "text" | "avatar" | "avatar-sm" | "stacked" | "pill";
};

/** Mirrors a Panel-wrapped data table (candidates, commissions, admin lists). */
export function TableSkeleton({
  columns,
  rows = 6,
  minWidth = "min-w-[720px]",
  cellPadding = "py-4",
  title,
}: {
  columns: SkeletonColumn[];
  rows?: number;
  minWidth?: string;
  cellPadding?: string;
  /** Width of a <SectionTitle> drawn inside the panel above the table (admin history tables). */
  title?: string;
}) {
  return (
    <Panel className="overflow-hidden p-0">
      {title ? (
        <div className="px-5 pt-5">
          <SectionTitleSkeleton width={title} />
        </div>
      ) : null}
      <div className="overflow-x-auto">
        <table className={cn("w-full text-sm", minWidth)}>
          <thead>
            <tr className="border-b border-border">
              {columns.map((c, i) => (
                <th key={i} scope="col" className="px-5 py-3">
                  <SkeletonText bar={cn(c.head, c.align === "right" && "ml-auto")} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }).map((_, r) => (
              <tr key={r} className="border-b border-border/60 last:border-0">
                {columns.map((c, i) => (
                  <td key={i} className={cn("px-5", cellPadding)}>
                    <SkeletonCell column={c} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function SkeletonCell({ column: c }: { column: SkeletonColumn }) {
  const right = c.align === "right" && "ml-auto";
  switch (c.kind) {
    case "avatar":
      return (
        <div className="flex items-center gap-3">
          <Skeleton className="size-10 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1">
            <SkeletonText className="h-6" bar={c.cell ?? "w-36"} />
            <SkeletonText bar="w-48 max-w-full" />
          </div>
        </div>
      );
    case "avatar-sm":
      return (
        <div className="flex items-center gap-3">
          <Skeleton className="size-9 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1">
            <SkeletonText bar={c.cell ?? "w-32"} />
            <SkeletonText className="h-4" bar="w-40 max-w-full" />
          </div>
        </div>
      );
    case "stacked":
      return (
        <div>
          <SkeletonText bar={cn(c.cell ?? "w-40", right)} />
          <SkeletonText className="h-4" bar={cn("w-28", right)} />
        </div>
      );
    case "pill":
      return <Skeleton className={cn("h-8 rounded-full", c.cell ?? "w-24", right)} />;
    default:
      return <SkeletonText bar={cn(c.cell ?? "w-20", right)} />;
  }
}

/** Mirrors <StatTile>: label + value in a muted rounded tile. */
export function StatTileSkeleton() {
  return (
    <div className="min-w-0 rounded-2xl bg-muted/60 px-3 py-2.5">
      <SkeletonText className="h-4" bar="w-20" />
      <SkeletonText className="mt-0.5 h-[22px]" bar="w-24" />
    </div>
  );
}

/** Mirrors <KpiTile> (min-h-40 pastel tile). */
export function KpiTileSkeleton({ className }: { className?: string }) {
  return <Skeleton className={cn("min-h-40 rounded-3xl", className)} />;
}

/** A labelled form field: label line + 40px control. */
export function FieldSkeleton({ label = "w-24", control = "h-10" }: { label?: string; control?: string }) {
  return (
    <div className="grid gap-2">
      <SkeletonText bar={label} />
      <Skeleton className={cn("rounded-xl", control)} />
    </div>
  );
}

/** Mirrors the create/edit forms: stacked p-6 panels of two-column fields, then the action row. */
export function FormPanelsSkeleton({ panels = [4, 4, 2], actions = true }: { panels?: number[]; actions?: boolean }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      {panels.map((fields, p) => (
        <Panel key={p} className="grid gap-5 p-6">
          <SkeletonText className="h-7" bar="w-40" />
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: fields }).map((_, i) => (
              <FieldSkeleton key={i} />
            ))}
          </div>
        </Panel>
      ))}
      {actions ? (
        <div className="flex flex-wrap justify-end gap-2">
          <Skeleton className="h-10 w-24 rounded-full" />
          <Skeleton className="h-10 w-36 rounded-full" />
        </div>
      ) : null}
    </div>
  );
}

/** A row of a divided list: optional leading dot/avatar, two lines, optional trailing bar. */
export function ListRowSkeleton({ lead, title = "w-56", sub = "w-80", trail, className }: { lead?: "avatar" | "ring" | "dot" | "icon"; title?: string; sub?: string | false; trail?: string; className?: string }) {
  return (
    <div className={cn("flex items-center gap-3 px-5 py-4", className)}>
      {lead === "avatar" ? <Skeleton className="size-10 shrink-0 rounded-full" /> : null}
      {lead === "ring" ? <Skeleton className="size-11 shrink-0 rounded-full" /> : null}
      {lead === "dot" ? <Skeleton className="size-2 shrink-0 self-start rounded-full mt-2" /> : null}
      {lead === "icon" ? <Skeleton className="size-10 shrink-0 rounded-xl" /> : null}
      <div className="min-w-0 flex-1">
        <SkeletonText className="h-6" bar={cn("max-w-full", title)} />
        {sub ? <SkeletonText bar={cn("max-w-full", sub)} /> : null}
      </div>
      {trail ? <Skeleton className={cn("h-8 shrink-0 rounded-full", trail)} /> : null}
    </div>
  );
}

/**
 * Mirrors the grouped sections of Referrals (received/sent) and Opportunities: a rounded card with a
 * header (eyebrow, title, meta) and divided rows with a score ring.
 */
export function GroupedSectionSkeleton({ rows = 3, aside = "w-28" }: { rows?: number; aside?: string | false }) {
  return (
    <div className="overflow-hidden rounded-3xl border border-border/60 bg-card">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border/60 px-5 py-3.5">
        <div className="min-w-0">
          <SkeletonText className="mb-0.5 h-4 w-20" />
          <SkeletonText className="h-6 w-56 max-w-full" />
          <SkeletonText className="h-4 w-24" />
        </div>
        {aside ? <Skeleton className={cn("h-8 rounded-full", aside)} /> : null}
      </div>
      <div className="divide-y divide-border/50">
        {Array.from({ length: rows }).map((_, i) => (
          <ListRowSkeleton key={i} lead="ring" title="w-44" sub="w-64" trail="w-24" className="px-4 py-3" />
        ))}
      </div>
    </div>
  );
}

/** Mirrors an icon + label + value row (candidate/job details): size-9 icon tile, xs label, sm value. */
export function InfoRowSkeleton({ value = "w-32" }: { value?: string }) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <Skeleton className="size-9 shrink-0 rounded-xl" />
      <div className="min-w-0 flex-1 pt-0.5">
        <SkeletonText className="h-4" bar="w-16" />
        <SkeletonText className="mt-0.5" bar={cn("max-w-full", value)} />
      </div>
    </div>
  );
}

/** A Panel with a <SectionTitle> and a few text lines: the generic detail-page section. */
export function SectionPanelSkeleton({ title = "w-40", lines = 3, className }: { title?: string; lines?: number; className?: string }) {
  const widths = ["w-full", "w-11/12", "w-4/5", "w-2/3", "w-3/4"];
  return (
    <Panel className={className}>
      <SectionTitleSkeleton width={title} />
      <div className="grid gap-2">
        {Array.from({ length: lines }).map((_, i) => (
          <SkeletonText key={i} bar={widths[i % widths.length]} />
        ))}
      </div>
    </Panel>
  );
}
