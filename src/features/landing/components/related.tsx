import { MarketingLink as Link } from "./marketing-link";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { PAGES, Reveal, type PageKey, type T } from "./shared";

/** "Keep exploring" cards at the bottom of a subpage, so every page leads to the next question. */
export function Related({ t, keys }: { t: T; keys: readonly PageKey[] }) {
  const items = keys.map((k) => PAGES.find((p) => p.key === k)!);
  return (
    <section className="px-4 pb-24 sm:px-6 sm:pb-32">
      <div className="mx-auto max-w-7xl">
        <h2 className="text-sm font-medium text-muted-foreground">{t("related")}</h2>
        <ul className="mt-5 grid gap-4 md:grid-cols-3">
          {items.map((item, i) => (
            <Reveal as="li" key={item.key} delay={i * 80}>
              <Link href={item.href} className={cn("group flex h-full items-start gap-4 rounded-[1.75rem] p-6 text-tile-foreground transition-transform duration-500 hover:-translate-y-1", item.tone)}>
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-tile-icon text-tile-icon-foreground" aria-hidden>
                  <item.icon className="size-5" />
                </span>
                <span className="flex-1">
                  <span className="block text-lg font-semibold tracking-tight">{t(`menu.items.${item.key}.title`)}</span>
                  <span className="mt-1 block text-sm opacity-80">{t(`menu.items.${item.key}.desc`)}</span>
                </span>
                <ArrowUpRight className="size-5 opacity-60 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" aria-hidden />
              </Link>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
