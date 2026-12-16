/**
 * One look for every chip in a form, whatever the field. Colour is kept for meaning (status,
 * errors, match results), never to tell form fields apart.
 * - CHOICE: pills you pick from (seniority, work arrangement…): outlined idle, solid when chosen.
 * - TAG: values you typed or picked into a list (skills, languages, countries): quiet grey.
 */
export const CHOICE = {
  idle: "border-border bg-background text-foreground hover:border-foreground/40 hover:bg-muted/50",
  selected: "border-foreground bg-foreground text-background",
} as const;

export const TAG = {
  chip: "bg-muted text-foreground",
  remove: "text-muted-foreground hover:bg-foreground/10 hover:text-foreground",
} as const;

/** 🇨🇦-style flag from an ISO 3166-1 alpha-2 code (falls back to letters where emoji flags aren't rendered). */
export function flagEmoji(code: string): string {
  if (!/^[A-Za-z]{2}$/.test(code)) return "";
  return String.fromCodePoint(...[...code.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}
