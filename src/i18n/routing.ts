// Language-prefixed URLs for the public marketing pages, so every language has its own indexable URL:
// English at the root (/faq), the others under a prefix (/fr/faq, /pt/faq). The app itself
// (workspace, auth, onboarding…) keeps one URL and reads the language from the cookie.
// No `server-only` import: the proxy and client components use this too.

import { DEFAULT_LOCALE, INTL_LOCALE, LOCALES, isLocale, type Locale } from "./config";

/** Every public marketing page. Keep in sync with MENU in features/landing/components/shared.tsx. */
export const MARKETING_PATHS = [
  "/",
  "/how-it-works",
  "/product/matching",
  "/product/integrations",
  "/product/commissions",
  "/security",
  "/for/independent-recruiters",
  "/for/agencies",
  "/for/hiring-recruiters",
  "/resources/split-calculator",
  "/faq",
  "/about",
  "/careers",
  "/contact",
] as const;

/** Request header the proxy sets on marketing pages; getLocale() trusts it over the cookie. */
export const LOCALE_HEADER = "x-locale";

export const isMarketingPath = (path: string) => (MARKETING_PATHS as readonly string[]).includes(path);

/** "/fr/faq" → { locale: "fr", path: "/faq" }; "/faq" → { locale: undefined, path: "/faq" }. */
export function splitLocale(pathname: string): { locale: Locale | undefined; path: string } {
  const seg = pathname.split("/")[1];
  if (!isLocale(seg)) return { locale: undefined, path: pathname };
  return { locale: seg, path: pathname.slice(seg.length + 1) || "/" };
}

/** The URL of a marketing page in a language. Non-marketing paths come back unchanged. */
export function localizePath(path: string, locale: Locale): string {
  if (locale === DEFAULT_LOCALE || !isMarketingPath(path)) return path;
  return path === "/" ? `/${locale}` : `/${locale}${path}`;
}

/** hreflang map for a marketing page (relative URLs, resolved against metadataBase). */
export function languageAlternates(path: string, toUrl: (p: string) => string = (p) => p): Record<string, string> {
  const map: Record<string, string> = Object.fromEntries(LOCALES.map((l) => [INTL_LOCALE[l], toUrl(localizePath(path, l))]));
  map["x-default"] = toUrl(path);
  return map;
}
