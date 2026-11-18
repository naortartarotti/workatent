import type { ReactNode } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/**
 * Server-side list search: a GET form that puts the term in `?q=` (or `name`) and keeps the other
 * list params (`keep`) as hidden fields. Submitting resets paging. Same look as the candidates / jobs search.
 */
export function ListSearch({
  action,
  value,
  placeholder,
  label,
  submitLabel,
  keep = {},
  name = "q",
  children,
}: {
  action: string;
  value: string;
  placeholder: string;
  label: string;
  submitLabel: string;
  keep?: Record<string, string | undefined>;
  name?: string;
  /** Extra controls (e.g. a filter select) between the input and the button. */
  children?: ReactNode;
}) {
  return (
    <form className="flex flex-col gap-2 sm:flex-row" role="search" action={action}>
      {Object.entries(keep).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input type="search" name={name} defaultValue={value} placeholder={placeholder} className="pl-10" aria-label={label} maxLength={80} />
      </div>
      {children}
      <Button type="submit" variant="secondary">
        {submitLabel}
      </Button>
    </form>
  );
}
