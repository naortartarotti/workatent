import { Panel } from "@/components/shared/card";
import { HeaderSkeleton } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/**
 * Loading shapes shared by the admin route skeletons (loading.tsx). Each one mirrors a real admin
 * building block: SectionTitle, the search form, the Cases header tabs, a panel table and pagination.
 */

const WIDTHS = ["w-28", "w-36", "w-24", "w-32", "w-20"] as const;
const w = (i: number) => WIDTHS[i % WIDTHS.length];

/** SectionTitle: an h2 line (mb-3), optionally with a small action on the right. */
export function SectionTitleSkeleton({ action = false, className }: { action?: boolean; className?: string }) {
  return (
    <div className={cn("mb-3 flex items-center justify-between gap-3", className)}>
      <Skeleton className="h-6 w-44 max-w-full rounded-lg" />
      {action ? <Skeleton className="h-4 w-14 rounded-md" /> : null}
    </div>
  );
}

/** The admin search form: input, optional status select (sm:w-56) and the Apply button. */
export function SearchFormSkeleton({ select = false }: { select?: boolean }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <Skeleton className="h-10 flex-1 rounded-xl" />
      {select ? <Skeleton className="h-10 w-full rounded-xl sm:w-56" /> : null}
      <Skeleton className="h-10 w-full rounded-full sm:w-24" />
    </div>
  );
}

/** CasesHeader: the page header plus the underlined Evidence / Disputes / Hire reports tabs. */
export function CasesHeaderSkeleton() {
  return (
    <>
      <HeaderSkeleton />
      <div className="-mx-1 -mt-2 overflow-hidden px-1">
        <div className="flex min-w-max gap-1 border-b border-border">
          {[0, 1, 2].map((i) => (
            <div key={i} className={cn("-mb-px flex min-h-11 items-center gap-2 border-b-2 px-3 sm:min-h-10", i === 0 ? "border-foreground/30" : "border-transparent")}>
              <Skeleton className={cn("h-4 rounded-md", i === 2 ? "w-24" : "w-16")} />
              {i < 2 ? <Skeleton className="h-4 w-5 rounded-full" /> : null}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

/** Pagination: summary on the left, previous / next on the right. */
export function PaginationSkeleton() {
  return (
    <div className="flex items-center justify-between">
      <Skeleton className="h-4 w-36 rounded-md" />
      <Skeleton className="h-8 w-20 rounded-full" />
    </div>
  );
}

export type CellShape = "org" | "person" | "stack" | "text" | "muted" | "num" | "pill" | "code" | "chips";

function Cell({ shape, i }: { shape: CellShape; i: number }) {
  switch (shape) {
    case "org":
    case "person":
      return (
        <div className="flex items-center gap-3">
          <Skeleton className={cn("size-9 shrink-0", shape === "org" ? "rounded-xl" : "rounded-full")} />
          <div className="grid min-w-0 flex-1 gap-1.5">
            <Skeleton className={cn("h-4 max-w-full rounded-md", w(i + 1))} />
            <Skeleton className="h-3 w-24 max-w-full rounded-md" />
          </div>
        </div>
      );
    case "stack":
      return (
        <div className="grid gap-1.5">
          <Skeleton className={cn("h-4 max-w-full rounded-md", w(i))} />
          <Skeleton className="h-3 w-32 max-w-full rounded-md" />
        </div>
      );
    case "num":
      return <Skeleton className="h-4 w-8 rounded-md" />;
    case "pill":
      return <Skeleton className="h-6 w-20 rounded-full" />;
    case "code":
      return <Skeleton className={cn("h-5 max-w-full rounded-md", w(i + 2))} />;
    case "chips":
      return (
        <div className="flex flex-wrap gap-1.5">
          <Skeleton className="h-6 w-28 rounded-full" />
          {i % 2 === 0 ? <Skeleton className="h-6 w-24 rounded-full" /> : null}
        </div>
      );
    case "muted":
      return <Skeleton className={cn("h-4 max-w-full rounded-md opacity-70", w(i + 3))} />;
    default:
      return <Skeleton className={cn("h-4 max-w-full rounded-md", w(i))} />;
  }
}

/**
 * A `<Panel className="p-0">` holding a `Table variant="panel"`: optional SectionTitle, the header row
 * (hidden on phones when the table stacks), then rows whose cells take the shape of the real cell.
 */
export function TablePanelSkeleton({ columns, rows = 6, title = false, stack = true }: { columns: CellShape[]; rows?: number; title?: boolean; stack?: boolean }) {
  const grow = (shape: CellShape) => (shape === "org" || shape === "person" || shape === "chips" ? "flex-[1.6]" : shape === "num" ? "flex-[0.6]" : "flex-1");
  return (
    <Panel className="overflow-hidden p-0">
      {title ? (
        <div className="px-5 pt-5">
          <SectionTitleSkeleton />
        </div>
      ) : null}
      <div className={cn("flex gap-4 border-b border-border px-5 py-3", stack && "max-sm:hidden")}>
        {columns.map((c, i) => (
          <div key={i} className={cn("min-w-0", grow(c))}>
            <Skeleton className="h-4 w-16 max-w-full rounded-md opacity-70" />
          </div>
        ))}
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className={cn("flex items-center gap-4 border-b border-border/60 px-5 py-3.5 last:border-0", stack && "max-sm:grid max-sm:gap-2.5 max-sm:px-4 max-sm:py-3")}>
          {columns.map((c, i) => (
            <div key={i} className={cn("min-w-0", grow(c))}>
              <Cell shape={c} i={r + i} />
            </div>
          ))}
        </div>
      ))}
    </Panel>
  );
}

/** A labelled form field: label, control, optional hint. */
export function FieldSkeleton({ control = "input", hint = false, className }: { control?: "input" | "textarea"; hint?: boolean; className?: string }) {
  return (
    <div className={cn("grid content-start gap-1.5", className)}>
      <Skeleton className="h-4 w-28 max-w-full rounded-md" />
      <Skeleton className={cn("rounded-xl", control === "textarea" ? "h-28" : "h-10")} />
      {hint ? <Skeleton className="h-3 w-56 max-w-full rounded-md opacity-70" /> : null}
    </div>
  );
}

/** A bordered case / evidence card inside a lg:grid-cols-2 list: chip, title, two lines, footer. */
export function CaseCardSkeleton({ footer = "button" }: { footer?: "button" | "link" | "buttons" }) {
  return (
    <Panel className="grid h-full gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="grid min-w-0 flex-1 gap-1.5">
          <Skeleton className="h-5 w-24 rounded-full" />
          <Skeleton className="h-5 w-56 max-w-full rounded-md" />
          <Skeleton className="h-4 w-64 max-w-full rounded-md opacity-70" />
        </div>
        <Skeleton className="h-6 w-16 shrink-0 rounded-full" />
      </div>
      <Skeleton className="h-4 w-48 max-w-full rounded-md opacity-70" />
      {footer === "buttons" ? (
        <div className="flex gap-2">
          <Skeleton className="h-8 w-24 rounded-full" />
          <Skeleton className="h-8 w-24 rounded-full" />
        </div>
      ) : footer === "link" ? (
        <Skeleton className="h-3 w-24 rounded-md" />
      ) : (
        <Skeleton className="h-9 w-36 rounded-full" />
      )}
    </Panel>
  );
}
