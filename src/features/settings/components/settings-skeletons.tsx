import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/**
 * Loading shapes for the settings route skeletons. The settings layout already renders the page
 * header and the tabs, so these only draw the section content.
 */

/** SectionTitle: the h2 line with its mb-3. */
export function SectionTitleSkeleton({ className, width = "w-44" }: { className?: string; width?: string }) {
  return <Skeleton className={cn("mb-3 h-6 max-w-full rounded-lg", width, className)} />;
}

/** A muted description paragraph under a section title. */
export function DescriptionSkeleton({ className }: { className?: string }) {
  return <Skeleton className={cn("h-4 w-full max-w-md rounded-md opacity-70", className)} />;
}

/** FormField: label, control and optional hint. */
export function FieldSkeleton({ control = "input", hint = false, className }: { control?: "input" | "textarea"; hint?: boolean; className?: string }) {
  return (
    <div className={cn("grid content-start gap-1.5", className)}>
      <Skeleton className="h-4 w-28 max-w-full rounded-md" />
      <Skeleton className={cn("rounded-xl", control === "textarea" ? "h-16" : "h-10")} />
      {hint ? <Skeleton className="h-3 w-56 max-w-full rounded-md opacity-70" /> : null}
    </div>
  );
}

/** The ghost "Back" button above the standing case and incident pages. */
export function BackButtonSkeleton() {
  return <Skeleton className="-ml-1 h-11 w-32 rounded-full sm:h-9" />;
}

/** A few full-width text lines, the last one shorter. */
export function ParagraphSkeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="grid gap-1.5">
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className={cn("h-4 rounded-md", i === lines - 1 ? "w-2/3" : "w-full")} />
      ))}
    </div>
  );
}

/** A notice sub-section: h3 then a line or two (rules cited, alleged conduct, when...). */
export function NoticeSectionSkeleton({ lines = 1 }: { lines?: number }) {
  return (
    <div className="grid gap-1.5">
      <Skeleton className="h-4 w-32 rounded-md" />
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className={cn("h-4 rounded-md opacity-80", i === lines - 1 ? "w-1/2" : "w-full")} />
      ))}
    </div>
  );
}
