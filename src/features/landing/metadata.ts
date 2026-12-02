import type { Metadata } from "next";
import { getLocale, getT } from "@/i18n/server";
import { INTL_LOCALE } from "@/i18n/config";
import { languageAlternates, localizePath } from "@/i18n/routing";
import { env } from "@/server/env";
import type { PageKey } from "./components/shared";

/**
 * Title, description, canonical URL, hreflang alternates and social cards for a public marketing
 * page. `path` is the unprefixed route; the canonical is that page in the current language.
 */
export async function marketingMetadata(page: "home" | PageKey, path: string): Promise<Metadata> {
  const [t, locale] = await Promise.all([getT("landing"), getLocale()]);
  const url = localizePath(path, locale);
  const title = page === "home" ? t("meta.title") : t(`pages.${page}.title`);
  const description = page === "home" ? t("meta.description") : t(`pages.${page}.description`);
  return {
    metadataBase: new URL(env.NEXT_PUBLIC_APP_URL),
    // Internal pages go through the root "%s · Workatent" template; the home title already has the brand.
    title: page === "home" ? { absolute: title } : title,
    description,
    alternates: { canonical: url, languages: languageAlternates(path) },
    openGraph: { type: "website", siteName: "Workatent", url, title, description, locale: INTL_LOCALE[locale].replace("-", "_") },
    twitter: { card: "summary_large_image", title, description },
  };
}
