import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/**
 * Loading shapes for the job create / edit routes (loading.tsx). Server-safe, no client code.
 * They mirror JobForm (role, requirements, partner referrals panels) and the JobImport card.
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

function Check({ className }: { className?: string }) {
  return (
    <div className={cn("flex min-h-10 items-center gap-2", className)}>
      <Skeleton className="size-4 shrink-0 rounded" />
      <Skeleton className="h-4 w-36 max-w-full rounded-md" />
    </div>
  );
}

/** "Import a job posting" card: header, mode switch, paste area, action row. */
export function JobImportSkeleton() {
  return (
    <div className={cn(PANEL, "grid grid-cols-[minmax(0,1fr)] gap-5 p-6")}>
      <div className="flex items-start gap-3">
        <Skeleton className="size-10 shrink-0 rounded-full" />
        <div className="grid min-w-0 flex-1 gap-1.5">
          <Skeleton className="h-5 w-44 rounded-md" />
          <Skeleton className="h-4 w-80 max-w-full rounded-md" />
        </div>
      </div>
      <Skeleton className="h-10 w-64 max-w-full rounded-full" />
      <Skeleton className="h-40 rounded-xl" />
      <div className="flex flex-wrap items-center gap-3">
        <Skeleton className="h-10 w-36 rounded-full" />
        <Skeleton className="h-4 w-48 max-w-full rounded-md" />
      </div>
    </div>
  );
}

/** JobForm. `buttons`: the cancel / save row at the bottom (edit); the new-job flow puts them in the header. */
export function JobFormSkeleton({ buttons = false }: { buttons?: boolean }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      {/* The role: title, contract, client + hide-client, description */}
      <div className={cn(PANEL, "grid gap-5 p-6")}>
        <Skeleton className="h-5 w-24 rounded-md" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field />
          <Field />
          <Field />
          <Check className="self-start sm:mt-[26px]" />
        </div>
        <Field input="h-44" />
      </div>

      {/* Requirements: required skills, seniority + arrangement, location, folded "more requirements" */}
      <div className={cn(PANEL, "grid gap-5 p-6")}>
        <Skeleton className="h-5 w-32 rounded-md" />
        <Field />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field />
          <Field />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field />
          <Field />
          <Field />
        </div>
        <div className="flex min-h-11 items-center justify-between gap-3 border-t border-border pt-4">
          <div className="grid min-w-0 gap-1.5">
            <Skeleton className="h-4 w-40 rounded-md" />
            <Skeleton className="h-3 w-56 max-w-full rounded-md" />
          </div>
          <Skeleton className="size-4 shrink-0 rounded" />
        </div>
      </div>

      {/* Partner referrals: open-to-partners card, visibility checkboxes, terms fields */}
      <div className={cn(PANEL, "grid gap-5 p-6")}>
        <Skeleton className="h-5 w-40 rounded-md" />
        <div className="flex items-start gap-3 rounded-2xl border border-border p-4">
          <Skeleton className="mt-0.5 size-4 shrink-0 rounded" />
          <div className="grid min-w-0 flex-1 gap-1.5">
            <Skeleton className="h-4 w-40 rounded-md" />
            <Skeleton className="h-4 w-full max-w-md rounded-md" />
          </div>
        </div>
        <div className="grid gap-3">
          <Skeleton className="h-4 w-44 rounded-md" />
          <div className="grid gap-2 sm:grid-cols-2">
            <Check />
            <Check />
            <Check />
            <Check />
          </div>
        </div>
        <div className="grid gap-4 border-t border-border/60 pt-5 sm:grid-cols-2">
          <Field />
          <Field />
          <Field />
          <Field />
        </div>
      </div>

      {buttons ? (
        <div className="flex flex-wrap justify-end gap-2">
          <Skeleton className="h-10 w-24 rounded-full" />
          <Skeleton className="h-10 w-36 rounded-full" />
        </div>
      ) : null}
    </div>
  );
}
