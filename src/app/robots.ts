import type { MetadataRoute } from "next";
import { env } from "@/server/env";
import { isComingSoon } from "@/lib/coming-soon";

const PRIVATE = ["/workspace/", "/admin", "/onboarding", "/invite", "/auth/", "/api/"];

/**
 * AI search and assistant crawlers, named explicitly so the policy is a deliberate choice: we want
 * the public pages cited in AI answers, and the app kept out like for every other bot.
 */
const AI_BOTS = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Google-Extended", "Applebot-Extended"];

export default function robots(): MetadataRoute.Robots {
  // Keep crawlers out entirely until launch.
  if (isComingSoon()) return { rules: { userAgent: "*", disallow: "/" } };
  const base = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE },
      { userAgent: AI_BOTS, allow: "/", disallow: PRIVATE },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
