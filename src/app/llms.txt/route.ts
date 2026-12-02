import landing from "@/i18n/messages/en/landing.json";
import { env } from "@/server/env";
import { MENU } from "@/features/landing/components/shared";

/**
 * /llms.txt (llmstxt.org): a plain-markdown map of the public site for AI assistants and answer
 * engines. Built from the English landing copy so it never drifts from the pages. The coming-soon
 * gate in proxy.ts keeps it hidden before launch.
 */
export function GET() {
  const base = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  const pages = landing.pages as Record<string, { title: string; description: string }>;
  const groups = landing.menu.groups as Record<string, string>;
  const faq = landing.faq.items as Record<string, { q: string; a: string }>;

  const body = [
    "# Workatent",
    "",
    `> ${landing.meta.description}`,
    "",
    `The site is available in English, French (Canada) at ${base}/fr and Portuguese (Brazil) at ${base}/pt.`,
    "",
    ...MENU.flatMap((g) => [
      `## ${groups[g.key] ?? g.key}`,
      "",
      ...g.items.map((i) => `- [${pages[i.key].title}](${base}${i.href}): ${pages[i.key].description}`),
      "",
    ]),
    "## FAQ",
    "",
    ...Object.values(faq).flatMap(({ q, a }) => [`### ${q}`, "", a, ""]),
  ].join("\n");

  return new Response(body, {
    headers: { "Content-Type": "text/markdown; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
