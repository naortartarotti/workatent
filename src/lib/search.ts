/**
 * Normalizes a list-search term before it goes into a PostgREST `ilike` / `or(...)` filter: the
 * characters that would change the filter's meaning (`%` and `*` wildcards, `,` and `()` separators,
 * `"` and `\` quoting, `{}` array literals) become spaces, then it's trimmed and capped at 80 characters. Same rule as the
 * candidates / jobs search. Returns "" when nothing searchable is left.
 */
export function searchTerm(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.replace(/[%*,(){}"\\]/g, " ").trim().slice(0, 80);
}

/** PostgREST answers a `.range()` past the last row with 416 / PGRST103: the caller falls back to page 1. */
export const isPastLastPage = (error: { code?: string } | null | undefined) => error?.code === "PGRST103";

/** `?page=` → a page number ≥ 1. */
export function pageParam(raw: unknown): number {
  const n = Math.floor(Number(typeof raw === "string" ? raw : 1));
  return Number.isFinite(n) && n > 0 ? n : 1;
}
