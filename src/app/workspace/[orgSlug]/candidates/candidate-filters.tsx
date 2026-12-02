"use client";

import { useEffect, useRef, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/shared/native-select";

const DEBOUNCE_MS = 300;

/**
 * Candidates list filters: apply on change (search debounced, status immediately) by rewriting the URL
 * search params (`q`, `status`, `owner`); the server page still does the filtering. Stays a plain GET form,
 * so without JS pressing Enter in the search box still submits both filters.
 */
export function CandidateFilters({
  action,
  q,
  status,
  owner,
  searchPlaceholder,
  searchLabel,
  statusLabel,
  children,
}: {
  action: string;
  q: string;
  status: string;
  owner: "me" | "team";
  searchPlaceholder: string;
  searchLabel: string;
  statusLabel: string;
  /** The status `<option>`s. */
  children: ReactNode;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  // Keep the fields in step when the URL changes from elsewhere (e.g. the "show them" link, back button),
  // without clobbering what the user is typing.
  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    const input = form.elements.namedItem("q");
    const select = form.elements.namedItem("status");
    if (input instanceof HTMLInputElement && document.activeElement !== input && input.value !== q) input.value = q;
    if (select instanceof HTMLSelectElement && select.value !== status) select.value = status;
  }, [q, status]);

  const apply = () => {
    if (timer.current) clearTimeout(timer.current);
    const form = formRef.current;
    if (!form) return;
    const data = new FormData(form);
    const nextQ = String(data.get("q") ?? "").trim();
    const nextStatus = String(data.get("status") ?? "all");
    // Same params as the server form; changing a filter goes back to page 1.
    const params = new URLSearchParams({
      ...(nextQ ? { q: nextQ } : {}),
      ...(nextStatus !== "all" ? { status: nextStatus } : {}),
      ...(owner === "me" ? { owner: "me" } : {}),
    });
    const qs = params.toString();
    startTransition(() => router.replace(qs ? `${action}?${qs}` : action, { scroll: false }));
  };

  const applyLater = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(apply, DEBOUNCE_MS);
  };

  return (
    <form
      ref={formRef}
      className="flex flex-col gap-2 sm:flex-row"
      role="search"
      action={action}
      aria-busy={pending || undefined}
      onSubmit={(e) => {
        e.preventDefault();
        apply();
      }}
    >
      {owner === "me" ? <input type="hidden" name="owner" value="me" /> : null}
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input name="q" defaultValue={q} placeholder={searchPlaceholder} className="pl-10" aria-label={searchLabel} onChange={applyLater} />
      </div>
      <div className="sm:w-56">
        <NativeSelect name="status" defaultValue={status} aria-label={statusLabel} onChange={apply}>
          {children}
        </NativeSelect>
      </div>
    </form>
  );
}
