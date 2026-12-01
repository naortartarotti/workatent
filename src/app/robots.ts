import type { MetadataRoute } from "next";
import { env } from "@/server/env";
import { isComingSoon } from "@/lib/coming-soon";

export default function robots(): MetadataRoute.Robots {
  // Keep crawlers out entirely until launch.
  if (isComingSoon()) return { rules: { userAgent: "*", disallow: "/" } };
  const base = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/workspace/", "/admin", "/onboarding", "/invite", "/auth/"] },
    sitemap: `${base}/sitemap.xml`,
  };
}
