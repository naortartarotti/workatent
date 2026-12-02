import type { CSSProperties, ReactNode } from "react";
import type { getT } from "@/i18n/server";
import { BriefcaseBusiness, Building2, Calculator, CircleDollarSign, Compass, Handshake, Mail, Users, MessageCircleQuestion, Plug, ShieldCheck, Sparkles, UserRound, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { MARKETING_PATHS } from "@/i18n/routing";

export type T = Awaited<ReturnType<typeof getT<"landing">>>;

/**
 * Public marketing pages, grouped as in the nav mega menu (and the footer). Each item has its own
 * page, title/description (`pages.<key>`) and menu copy (`menu.items.<key>`).
 */
export const MENU = [
  {
    key: "product",
    items: [
      { key: "how", href: "/how-it-works", icon: Handshake, tone: "bg-tile-yellow" },
      { key: "matching", href: "/product/matching", icon: Sparkles, tone: "bg-tile-green" },
      { key: "integrations", href: "/product/integrations", icon: Plug, tone: "bg-tile-lilac" },
      { key: "commissions", href: "/product/commissions", icon: CircleDollarSign, tone: "bg-tile-blue" },
      { key: "security", href: "/security", icon: ShieldCheck, tone: "bg-tile-yellow" },
    ],
  },
  {
    key: "audiences",
    items: [
      { key: "independent", href: "/for/independent-recruiters", icon: UserRound, tone: "bg-tile-yellow" },
      { key: "agencies", href: "/for/agencies", icon: Building2, tone: "bg-tile-blue" },
      { key: "hiring", href: "/for/hiring-recruiters", icon: BriefcaseBusiness, tone: "bg-tile-lilac" },
    ],
  },
  {
    key: "resources",
    items: [
      { key: "calculator", href: "/resources/split-calculator", icon: Calculator, tone: "bg-tile-green" },
      { key: "faq", href: "/faq", icon: MessageCircleQuestion, tone: "bg-tile-blue" },
    ],
  },
  {
    key: "company",
    items: [
      { key: "about", href: "/about", icon: Compass, tone: "bg-tile-yellow" },
      { key: "careers", href: "/careers", icon: Users, tone: "bg-tile-lilac" },
      { key: "contact", href: "/contact", icon: Mail, tone: "bg-tile-green" },
    ],
  },
] as const satisfies readonly { key: string; items: readonly { key: string; href: (typeof MARKETING_PATHS)[number]; icon: LucideIcon; tone: string }[] }[];

export type MenuGroup = (typeof MENU)[number];
export type PageKey = MenuGroup["items"][number]["key"];
export const PAGES = MENU.flatMap((g) => g.items as readonly MenuGroup["items"][number][]);
export const pageHref = (key: PageKey) => PAGES.find((p) => p.key === key)!.href;

export const display = "font-semibold tracking-[-0.045em] text-balance";

/** Fades/slides a block in the first time it scrolls into view (see RevealObserver + globals.css). */
export function Reveal({ children, delay = 0, className, as: Tag = "div" }: { children: ReactNode; delay?: number; className?: string; as?: "div" | "li" | "section" | "p" }) {
  return (
    <Tag data-reveal="" className={className} style={delay ? ({ "--reveal-delay": `${delay}ms` } as CSSProperties) : undefined}>
      {children}
    </Tag>
  );
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn("inline-flex items-center gap-2 rounded-full border border-border/70 bg-card px-3.5 py-1.5 text-[13px] font-medium text-muted-foreground", className)}>
      <span className="size-1.5 rounded-full bg-tile-yellow ring-4 ring-tile-yellow/30" aria-hidden />
      {children}
    </p>
  );
}

/** `as="h1"` on the section that opens an internal page, `h2` everywhere else. */
export function SectionHeader({ eyebrow, title, subtitle, className, center, as: Heading = "h2" }: { eyebrow: string; title: string; subtitle?: string; className?: string; center?: boolean; as?: "h1" | "h2" }) {
  return (
    <div className={cn(center && "mx-auto text-center", className)}>
      <Reveal>
        <Eyebrow>{eyebrow}</Eyebrow>
      </Reveal>
      <Reveal delay={80}>
        <Heading className={cn(display, "mt-5 text-[clamp(2.4rem,6vw,5rem)] leading-[0.95]")}>{title}</Heading>
      </Reveal>
      {subtitle ? (
        <Reveal delay={160}>
          <p className={cn("mt-5 max-w-xl text-lg text-muted-foreground sm:text-xl", center && "mx-auto")}>{subtitle}</p>
        </Reveal>
      ) : null}
    </div>
  );
}
