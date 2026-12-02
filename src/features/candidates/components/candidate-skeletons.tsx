import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/**
 * Loading shapes for the candidate create / edit / import routes (loading.tsx). Server-safe, no client code.
 * They mirror CandidateForm, ResumeImport and ImportWizard: same panels, radii and breakpoints.
 */

const PANEL = "rounded-3xl border border-card-border bg-card shadow-card";

function Field({ className, input = "h-10" }: { className?: string; input?: string }) {
  return (
    <div className={cn("grid gap-2", className)}>
      <Skeleton className="h-4 w-24 rounded-md" />
      <Skeleton className={cn("rounded-xl", input)} />
    </div>
  );
}

function Chips({ widths }: { widths: string[] }) {
  return (
    <div className="grid gap-2">
      <Skeleton className="mb-2 h-4 w-28 rounded-md" />
      <div className="flex flex-wrap gap-2">
        {widths.map((w, i) => <Skeleton key={i} className={cn("h-9 rounded-full", w)} />)}
      </div>
    </div>
  );
}

/** Collapsible form section header: tinted icon badge, title + summary, chevron. */
function SectionHead() {
  return (
    <div className="flex items-center gap-3 p-5">
      <Skeleton className="size-9 shrink-0 rounded-xl" />
      <div className="grid min-w-0 flex-1 gap-1.5">
        <Skeleton className="h-4 w-36 max-w-full rounded-md" />
        <Skeleton className="h-3.5 w-64 max-w-full rounded-md" />
      </div>
      <Skeleton className="size-4 shrink-0 rounded" />
    </div>
  );
}

/** The name card that opens the form: initials tile + full name input. */
function NamePanel({ manualRow }: { manualRow: boolean }) {
  return (
    <div className={cn(PANEL, "grid gap-4 p-5 sm:p-6")}>
      <div className="flex items-center gap-4">
        <Skeleton className="size-14 shrink-0 rounded-2xl sm:size-16" />
        <Field className="flex-1" input="h-11" />
      </div>
      {manualRow ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border/60 pt-4">
          <Skeleton className="h-10 w-44 rounded-full" />
          <Skeleton className="h-4 w-56 max-w-full rounded-md" />
        </div>
      ) : null}
    </div>
  );
}

function Buttons({ count }: { count: number }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row-reverse sm:justify-start">
      {Array.from({ length: count }).map((_, i) => <Skeleton key={i} className="h-10 w-full rounded-full sm:w-32" />)}
    </div>
  );
}

/** "Import a resume" card above the new-candidate form: header, mode switch, drop zone, action row. */
export function ResumeImportSkeleton() {
  return (
    <div className={cn(PANEL, "grid gap-5 p-6")}>
      <div className="flex items-start gap-3">
        <Skeleton className="size-10 shrink-0 rounded-full" />
        <div className="grid min-w-0 flex-1 gap-1.5">
          <Skeleton className="h-5 w-40 rounded-md" />
          <Skeleton className="h-4 w-80 max-w-full rounded-md" />
        </div>
      </div>
      <Skeleton className="h-10 w-72 max-w-full rounded-full" />
      <Skeleton className="h-36 rounded-2xl" />
      <div className="flex flex-wrap items-center gap-3">
        <Skeleton className="h-10 w-36 rounded-full" />
        <Skeleton className="h-4 w-48 max-w-full rounded-md" />
      </div>
    </div>
  );
}

/**
 * CandidateForm. `new`: only the name card (with the "fill in manually" row) until a resume is imported.
 * `edit`: name card, then the five folding sections, the first two open (contact, matching).
 */
export function CandidateFormSkeleton({ variant }: { variant: "new" | "edit" }) {
  if (variant === "new") {
    return (
      <div className="grid gap-4">
        <NamePanel manualRow />
        <Buttons count={2} />
      </div>
    );
  }
  return (
    <div className="grid gap-4">
      <NamePanel manualRow={false} />

      {/* Contact: headline, then email / phone / LinkedIn / postal code two by two */}
      <div className={PANEL}>
        <SectionHead />
        <div className="grid gap-6 px-5 pt-1 pb-6 sm:px-6">
          <Field />
          <div className="grid gap-3 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 rounded-xl" />)}
          </div>
        </div>
      </div>

      {/* Matching: skills, seniority chips + years stepper, languages, arrangements, location */}
      <div className={PANEL}>
        <SectionHead />
        <div className="grid gap-6 px-5 pt-1 pb-6 sm:px-6">
          <Field />
          <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_auto]">
            <Chips widths={["w-20", "w-24", "w-20", "w-24", "w-20"]} />
            <Field className="w-40" />
          </div>
          <Field />
          <Chips widths={["w-24", "w-24", "w-28"]} />
          <div className="grid gap-4 sm:grid-cols-3">
            <Field />
            <Field />
            <Field />
          </div>
        </div>
      </div>

      {/* More details, mobility, notes: folded */}
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className={PANEL}>
          <SectionHead />
        </div>
      ))}

      <Buttons count={2} />
    </div>
  );
}

/** ImportWizard before a file is chosen: file input, hint + template link, disclosure, preview button. */
export function ImportWizardSkeleton() {
  return (
    <div className={cn(PANEL, "grid gap-3 p-6")}>
      <Skeleton className="h-4 w-28 rounded-md" />
      <Skeleton className="h-10 rounded-xl" />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Skeleton className="h-4 w-80 max-w-full rounded-md" />
        <Skeleton className="h-4 w-32 rounded-md" />
      </div>
      <Skeleton className="h-5 w-48 rounded-md" />
      <Skeleton className="mt-1 h-10 w-32 rounded-full" />
    </div>
  );
}
