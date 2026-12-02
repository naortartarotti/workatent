import type { MetadataRoute } from "next";
import { env } from "@/server/env";
import { isComingSoon } from "@/lib/coming-soon";
import { LOCALES } from "@/i18n/config";
import { MARKETING_PATHS, languageAlternates, localizePath } from "@/i18n/routing";

/** Every marketing page in every language, each entry listing its hreflang alternates. */
export default function sitemap(): MetadataRoute.Sitemap {
  if (isComingSoon()) return [];
  const base = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  const abs = (p: string) => `${base}${p}`;
  return MARKETING_PATHS.flatMap((path) =>
    LOCALES.map((l) => ({
      url: abs(localizePath(path, l)),
      changeFrequency: "monthly" as const,
      priority: path === "/" ? 1 : 0.8,
      alternates: { languages: languageAlternates(path, abs) },
    })),
  );
}
