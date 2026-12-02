"use client";

import { useEffect, useRef, useState } from "react";
import { MarketingLink as Link } from "./marketing-link";
import { splitLocale } from "@/i18n/routing";
import { usePathname } from "next/navigation";
import { ArrowRight, ChevronDown, Menu, X } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { MENU, type MenuGroup } from "./shared";

type GroupKey = MenuGroup["key"];

export function LandingNav() {
  const t = useT("landing");
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState<GroupKey | null>(null);
  const [mobileGroup, setMobileGroup] = useState<GroupKey | null>("product");
  // Compare against the unprefixed path: /fr/faq is the FAQ page too.
  const pathname = splitLocale(usePathname()).path;
  const headerRef = useRef<HTMLElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // When a hover just opened a group, the click that follows must not close it again.
  const hoverOpenedAt = useRef(0);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close everything on navigation (state reset during render, React's pattern for derived resets).
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpenGroup(null);
    setMobileOpen(false);
  }

  // Escape and outside clicks close the open panel.
  useEffect(() => {
    if (!openGroup && !mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenGroup(null);
        setMobileOpen(false);
      }
    };
    const onClick = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) setOpenGroup(null);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onClick);
    };
  }, [openGroup, mobileOpen]);

  const hoverOpen = (key: GroupKey, at: number) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    if (openGroup !== key) hoverOpenedAt.current = at;
    setOpenGroup(key);
  };
  const clickToggle = (key: GroupKey, at: number) => {
    if (openGroup === key && at - hoverOpenedAt.current > 500) setOpenGroup(null);
    else setOpenGroup(key);
  };
  const hoverClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpenGroup(null), 160);
  };

  const active = MENU.find((g) => g.key === openGroup);
  const inGroup = (g: MenuGroup) => g.items.some((i) => i.href === pathname);

  return (
    <header ref={headerRef} className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5 sm:pt-4" onMouseLeave={hoverClose}>
      <div
        className={cn(
          "mx-auto flex max-w-7xl items-center gap-3 rounded-full border px-3 py-2 pl-5 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
          scrolled || mobileOpen || openGroup ? "border-border/70 bg-card/80 shadow-raised backdrop-blur-xl" : "border-transparent bg-transparent",
        )}
      >
        <Link href="/" aria-label="Workatent" className="shrink-0 rounded-full">
          <Logo />
        </Link>

        <nav aria-label={t("nav.label")} className="mx-auto hidden items-center gap-1 lg:flex">
          {MENU.map((g) => (
            <button
              key={g.key}
              type="button"
              aria-expanded={openGroup === g.key}
              aria-controls="landing-mega-menu"
              data-active={inGroup(g) || undefined}
              onMouseEnter={(e) => hoverOpen(g.key, e.timeStamp)}
              onClick={(e) => clickToggle(g.key, e.timeStamp)}
              className="inline-flex items-center gap-1 rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground aria-expanded:bg-accent aria-expanded:text-foreground data-active:text-foreground"
            >
              {t(`menu.groups.${g.key}`)}
              <ChevronDown className={cn("size-3.5 transition-transform duration-300", openGroup === g.key && "rotate-180")} aria-hidden />
            </button>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1.5 lg:ml-0">
          <Button asChild variant="ghost" className="hidden md:inline-flex">
            <Link href="/sign-in">{t("nav.signIn")}</Link>
          </Button>
          <Button asChild className="group">
            <Link href="/sign-up">
              {t("nav.getStarted")}
              <ArrowRight className="transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="lg:hidden"
            aria-expanded={mobileOpen}
            aria-controls="landing-mobile-menu"
            aria-label={mobileOpen ? t("nav.closeMenu") : t("nav.openMenu")}
            onClick={() => setMobileOpen((o) => !o)}
          >
            {mobileOpen ? <X className="size-[18px]" aria-hidden /> : <Menu className="size-[18px]" aria-hidden />}
          </Button>
        </div>
      </div>

      {/* Desktop mega menu: one panel, its content follows the hovered/clicked group. */}
      <div
        id="landing-mega-menu"
        hidden={!active}
        onMouseEnter={(e) => active && hoverOpen(active.key, e.timeStamp)}
        className="mx-auto mt-2 hidden max-w-4xl lg:block"
      >
        {active ? (
          <div key={active.key} className="match-panel-content rounded-[2rem] border border-border/70 bg-card/95 p-3 shadow-overlay backdrop-blur-xl">
            <p className="px-4 pt-2 pb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">{t(`menu.groups.${active.key}`)}</p>
            <ul className={cn("grid gap-1", active.items.length > 3 ? "grid-cols-2" : "grid-cols-1 sm:grid-cols-2")}>
              {active.items.map((item) => (
                <li key={item.key}>
                  <Link
                    href={item.href}
                    aria-current={pathname === item.href ? "page" : undefined}
                    className="group flex items-start gap-4 rounded-2xl p-3 transition-colors hover:bg-accent aria-[current=page]:bg-accent"
                  >
                    <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl text-tile-foreground transition-transform duration-300 group-hover:scale-105", item.tone)} aria-hidden>
                      <item.icon className="size-5" />
                    </span>
                    <span>
                      <span className="flex items-center gap-1 font-semibold tracking-tight">
                        {t(`menu.items.${item.key}.title`)}
                        <ArrowRight className="size-3.5 -translate-x-1 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100" aria-hidden />
                      </span>
                      <span className="mt-0.5 block text-sm text-muted-foreground">{t(`menu.items.${item.key}.desc`)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>

      {/* Mobile menu: groups as an accordion. */}
      <div
        id="landing-mobile-menu"
        hidden={!mobileOpen}
        className="mx-auto mt-2 max-h-[calc(100dvh-6rem)] max-w-7xl overflow-y-auto rounded-[2rem] border border-border/70 bg-card/95 p-3 shadow-overlay backdrop-blur-xl lg:hidden"
      >
        <nav aria-label={t("nav.label")} className="grid gap-1">
          {MENU.map((g) => {
            const expanded = mobileGroup === g.key;
            return (
              <div key={g.key}>
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setMobileGroup(expanded ? null : g.key)}
                  className="flex w-full items-center justify-between rounded-2xl px-4 py-3 text-lg font-medium tracking-tight hover:bg-accent"
                >
                  {t(`menu.groups.${g.key}`)}
                  <ChevronDown className={cn("size-5 transition-transform duration-300", expanded && "rotate-180")} aria-hidden />
                </button>
                {expanded ? (
                  <ul className="grid gap-0.5 pb-2 pl-2">
                    {g.items.map((item) => (
                      <li key={item.key}>
                        <Link
                          href={item.href}
                          aria-current={pathname === item.href ? "page" : undefined}
                          className="flex items-center gap-3 rounded-2xl px-3 py-2.5 hover:bg-accent aria-[current=page]:bg-accent"
                        >
                          <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl text-tile-foreground", item.tone)} aria-hidden>
                            <item.icon className="size-4" />
                          </span>
                          <span className="font-medium">{t(`menu.items.${item.key}.title`)}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            );
          })}
          <Link href="/sign-in" className="rounded-2xl px-4 py-3 text-lg font-medium tracking-tight hover:bg-accent md:hidden">
            {t("nav.signIn")}
          </Link>
        </nav>
      </div>
    </header>
  );
}
