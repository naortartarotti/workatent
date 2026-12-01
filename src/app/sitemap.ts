import type { MetadataRoute } from "next";
import { env } from "@/server/env";
import { isComingSoon } from "@/lib/coming-soon";
import { PAGES } from "@/features/landing/components/shared";

export default function sitemap(): MetadataRoute.Sitemap {
  if (isComingSoon()) return [];
  const base = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  return [
    { url: `${base}/`, changeFrequency: "monthly", priority: 1 },
    ...PAGES.map((p) => ({ url: `${base}${p.href}`, changeFrequency: "monthly" as const, priority: 0.8 })),
  ];
}
