"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/client";

/** A settings tab. `match` lists other paths that belong to it (e.g. Compliance owns /settings/audit). */
export type SettingsTab = { href: string; label: string; match?: string[] };

export function SettingsNav({ items }: { items: SettingsTab[] }) {
  const t = useT("settings");
  const pathname = usePathname();
  // The longest matching path wins, so /settings/connectors/greenhouse highlights "Connectors"
  // and /settings/standing/123 highlights "Compliance".
  const current = items
    .flatMap((i) => [i.href, ...(i.match ?? [])].map((path) => ({ tab: i.href, path })))
    .filter(({ path }) => pathname === path || pathname.startsWith(`${path}/`))
    .sort((a, b) => b.path.length - a.path.length)[0]?.tab;
  return (
    <nav aria-label={t("nav.label")} className="flex flex-wrap gap-2">
      {items.map((i) => {
        const active = i.href === current;
        return (
          <Link key={i.href} href={i.href} aria-current={active ? "page" : undefined}
            className={cn("rounded-full border px-4 py-2 text-sm font-medium", active ? "border-foreground bg-foreground text-background" : "border-border bg-card hover:bg-accent")}>
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}
