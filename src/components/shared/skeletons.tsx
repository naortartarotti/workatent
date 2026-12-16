import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { getT } from "@/i18n/server";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/shared/page-header";

/**
 * Primitives for route loading skeletons (loading.tsx). Each route composes its own skeleton that mirrors
 * its page; feature-specific shapes live in src/features/<feature>/components/*-skeleton(s).tsx.
 */

/** Page wrapper for a loading.tsx: same grid + gap as the pages, with aria-busy and the loading label. */
export async function SkeletonPage({ className, children }: { className?: string; children: ReactNode }) {
  const t = await getT("auth");
  return (
    <div className={cn("grid grid-cols-[minmax(0,1fr)] gap-6", className)} aria-busy="true" aria-label={t("app.loading")}>
      {children}
    </div>
  );
}

/** A skeleton bar that can sit inside a heading or paragraph (a <span>, not a <div>). */
const Bar = ({ className }: { className?: string }) => <span data-slot="skeleton" className={cn("inline-block animate-pulse rounded-md bg-accent align-middle", className)} />;

/**
 * The real page header in a loading.tsx: static text (title, description from the translations) shows at
 * once, only what depends on data is a skeleton. Leave `title` / `description` out to get a bar instead;
 * `description={null}` for none. `actions` = number of button placeholders (their links need data).
 */
export function LoadingHeader({ title, description, actions = 0 }: { title?: ReactNode; description?: ReactNode | null; actions?: number }) {
  return (
    <PageHeader
      title={title ?? <Bar className="h-7 w-56 max-w-full rounded-xl" />}
      description={description === undefined ? <Bar className="h-4 w-96 max-w-full rounded-lg" /> : (description ?? undefined)}
      actions={actions > 0 ? <>{Array.from({ length: actions }).map((_, i) => <Bar key={i} className="h-9 w-32 rounded-full" />)}</> : undefined}
    />
  );
}

/** Title + description, like PageHeader. Prefer `LoadingHeader` when the title is static text. `actions` adds the button(s) on the right. */
export function HeaderSkeleton({ actions = 0, eyebrow = false, leading = false }: { actions?: number; eyebrow?: boolean; leading?: boolean }) {
  return (
    <div className="mx-[calc(var(--page-px)*-1)] px-(--page-px) flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-border/60 py-4 lg:py-5">
      {leading ? <Skeleton className="size-12 shrink-0 rounded-full" /> : null}
      <div className="grid min-w-0 flex-1 gap-2">
        {eyebrow ? <Skeleton className="h-3.5 w-40 max-w-full rounded-md" /> : null}
        <Skeleton className="h-7 w-56 max-w-full rounded-xl" />
        <Skeleton className="h-4 w-96 max-w-full rounded-lg" />
      </div>
      {actions > 0 ? (
        <div className="flex gap-2">
          {Array.from({ length: actions }).map((_, i) => <Skeleton key={i} className="h-9 w-32 rounded-full" />)}
        </div>
      ) : null}
    </div>
  );
}

export function TilesSkeleton({ count, className }: { count: number; className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 gap-3 xl:grid-cols-4", className)}>
      {Array.from({ length: count }).map((_, i) => <Skeleton key={i} className="h-24 rounded-3xl" />)}
    </div>
  );
}
