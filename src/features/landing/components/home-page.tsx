import type { CSSProperties } from "react";
import Image from "next/image";
import { MarketingLink as Link } from "./marketing-link";
import { Archive, ArrowRight, ArrowUpRight, BriefcaseBusiness, CircleDollarSign, Hourglass, ShieldAlert, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getT } from "@/i18n/server";
import { display, Eyebrow, MENU, Reveal, SectionHeader, type T } from "./shared";
import { HeroMatches } from "./hero-matches";
import { HomeJsonLd } from "../structured-data";
import { AUDIENCE_PHOTOS } from "../audience-photos";
import meeting from "../assets/meeting.jpg";

/**
 * The home page tells one story: the outcome (hero), the problem agencies live with, the turn, the
 * solution Workatent delivers (one answer per problem), then one door into each product page and
 * each audience page. The details live on those pages.
 */

const POINTS = ["a", "b", "c"] as const;
export async function HomePage() {
  const t = await getT("landing");
  return (
    <>
      <HomeJsonLd t={t} />
      <Hero t={t} />
      <Focus t={t} />
      <Problem t={t} />
      <Statement t={t} />
      <Solution t={t} />
      <PhotoBand t={t} />
      <ProductTour t={t} />
      <Audiences t={t} />
    </>
  );
}

/* ------------------------------------------------------------------------------------------ */

function Hero({ t }: { t: T }) {
  const lines = [t("hero.line1"), t("hero.line2")];
  return (
    <section className="relative px-4 pt-28 pb-16 sm:px-6 sm:pt-40 lg:pb-28">
      {/* Soft pastel glows, the same tones as the workspace KPI tiles. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-0 overflow-hidden">
        <div className="lp-blob absolute -top-40 -left-32 size-[34rem] rounded-full bg-tile-yellow/50 blur-3xl" />
        <div className="lp-blob absolute top-24 right-[-10rem] size-[30rem] rounded-full bg-tile-lilac/60 blur-3xl [animation-delay:-6s]" />
      </div>

      <div className="relative mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-7">
          <div className="lp-rise" style={{ "--rise-delay": "0ms" } as CSSProperties}>
            <Eyebrow>{t("hero.eyebrow")}</Eyebrow>
          </div>
          <h1 className={cn(display, "mt-7 text-[clamp(3rem,6.4vw,6rem)] leading-[0.92]")}>
            {lines.map((line, i) => (
              <span key={i} className="block overflow-hidden pb-[0.08em]">
                <span className="lp-line block" style={{ "--rise-delay": `${120 + i * 120}ms` } as CSSProperties}>
                  {i === 1 ? <span className="lp-highlight">{line}</span> : line}
                </span>
              </span>
            ))}
          </h1>
          <p className="lp-rise mt-8 max-w-lg text-lg leading-relaxed text-muted-foreground sm:text-xl" style={{ "--rise-delay": "420ms" } as CSSProperties}>
            {t("hero.subtitle")}
          </p>
          <div className="lp-rise mt-10 flex flex-wrap items-center gap-3" style={{ "--rise-delay": "520ms" } as CSSProperties}>
            <Button asChild size="lg" className="group h-14 px-8 text-base">
              <Link href="/sign-up">
                {t("hero.primary")}
                <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" aria-hidden />
              </Link>
            </Button>
            <Button asChild size="lg" variant="ghost" className="group h-14 px-6 text-base">
              <Link href="/how-it-works">
                {t("hero.secondary")}
                <ArrowUpRight className="size-4 opacity-60 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" aria-hidden />
              </Link>
            </Button>
          </div>
        </div>

        <div className="relative lg:col-span-5">
          <HeroMatches />

          {/* The agreed split floats over the deck. */}
          <div className="lp-pop absolute -bottom-5 left-6 z-40 sm:left-10" style={{ "--rise-delay": "1000ms" } as CSSProperties}>
            <div className="lp-float flex items-center gap-3 rounded-full bg-tile-yellow py-2.5 pr-5 pl-2.5 text-tile-foreground shadow-float [animation-delay:-3s]">
              <span className="grid size-9 place-items-center rounded-full bg-tile-icon text-tile-icon-foreground" aria-hidden>
                <CircleDollarSign className="size-[18px]" />
              </span>
              <span className="text-sm">
                <span className="block text-xs opacity-75">{t("hero.card.splitTitle")}</span>
                <span className="font-semibold tabular-nums">{t("hero.card.splitBody")}</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}


/* ------------------------------------------------------------------------------------------ */

/** Where the founding network starts: a static, honest list. */
function Focus({ t }: { t: T }) {
  const keys = ["a", "b", "c", "d"] as const;
  const tones = ["bg-tile-yellow", "bg-tile-blue", "bg-tile-lilac", "bg-tile-green"];
  return (
    <section aria-labelledby="focus-label" className="border-y border-border/60 bg-canvas/60 px-4 py-6 sm:px-6">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3">
        <h2 id="focus-label" className="mr-2 text-sm font-medium text-muted-foreground">{t("focus.label")}</h2>
        <ul className="flex flex-wrap gap-2.5">
          {keys.map((k, i) => (
            <li key={k} className="flex items-center gap-2.5 rounded-full border border-border/60 bg-card px-4 py-2 text-[15px] font-medium">
              <span className={cn("size-2.5 rounded-full", tones[i])} aria-hidden />
              {t(`focus.items.${k}`)}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------------------------ */

/** The problem: three pains every agency recognises, numbered so the solution can answer each one. */
function Problem({ t }: { t: T }) {
  const icons = [Archive, Hourglass, ShieldAlert];
  return (
    <section className="px-4 pt-24 sm:px-6 sm:pt-32">
      <div className="mx-auto max-w-7xl">
        <SectionHeader eyebrow={t("problem.eyebrow")} title={t("problem.title")} subtitle={t("problem.subtitle")} className="max-w-4xl" />
        <ul className="mt-14 grid gap-4 lg:grid-cols-3">
          {POINTS.map((k, i) => {
            const Icon = icons[i];
            return (
              <Reveal as="li" key={k} delay={i * 90} className="flex h-full flex-col rounded-[2rem] border border-card-border bg-card p-7 shadow-card sm:p-8">
                <div className="flex items-center justify-between">
                  <span className="grid size-12 place-items-center rounded-full bg-attention-soft text-attention" aria-hidden>
                    <Icon className="size-5" />
                  </span>
                  <span className="text-sm font-semibold tabular-nums text-muted-foreground" aria-hidden>0{i + 1}</span>
                </div>
                <h3 className="mt-8 text-2xl font-semibold tracking-tight">{t(`problem.items.${k}.title`)}</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{t(`problem.items.${k}.body`)}</p>
              </Reveal>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------------------------ */

/** The solution: one answer per problem, same numbering, in the product's tile colours. */
function Solution({ t }: { t: T }) {
  const icons = [Sparkles, BriefcaseBusiness, ShieldCheck];
  const tones = ["bg-tile-green", "bg-tile-blue", "bg-tile-lilac"];
  return (
    <section className="px-4 pb-24 sm:px-6 sm:pb-32">
      <div className="mx-auto max-w-7xl">
        <SectionHeader eyebrow={t("solution.eyebrow")} title={t("solution.title")} subtitle={t("solution.subtitle")} className="max-w-4xl" />
        <ul className="mt-14 grid gap-4 lg:grid-cols-3">
          {POINTS.map((k, i) => {
            const Icon = icons[i];
            return (
              <Reveal as="li" key={k} delay={i * 90} className={cn("flex h-full flex-col rounded-[2rem] p-7 text-tile-foreground sm:p-8", tones[i])}>
                <div className="flex items-center justify-between">
                  <span className="grid size-12 place-items-center rounded-full bg-tile-icon text-tile-icon-foreground" aria-hidden>
                    <Icon className="size-5" />
                  </span>
                  <span className="text-sm font-semibold opacity-75">{t(`solution.items.${k}.answers`)}</span>
                </div>
                <h3 className="mt-8 text-2xl font-semibold tracking-tight">{t(`solution.items.${k}.title`)}</h3>
                <p className="mt-3 text-[15px] leading-relaxed opacity-80">{t(`solution.items.${k}.body`)}</p>
              </Reveal>
            );
          })}
        </ul>
        <Reveal delay={200} className="mt-10 flex flex-wrap items-center gap-3">
          <Button asChild size="lg" className="group h-14 px-8 text-base">
            <Link href="/sign-up">
              {t("hero.primary")}
              <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </Button>
          <Button asChild size="lg" variant="ghost" className="group h-14 px-6 text-base">
            <Link href="/how-it-works">
              {t("hero.secondary")}
              <ArrowUpRight className="size-4 opacity-60 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" aria-hidden />
            </Link>
          </Button>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------------------------ */

/** The turn between problem and solution, revealed word by word on scroll. */
function Statement({ t }: { t: T }) {
  const words = t("statement.text").split(" ");
  return (
    <section className="px-4 py-24 sm:px-6 sm:py-32">
      <p className={cn(display, "mx-auto max-w-5xl text-[clamp(1.75rem,4.2vw,3.5rem)] leading-[1.1] tracking-[-0.035em]")}>
        {words.map((w, i) => (
          <span key={i} className="lp-word" style={{ "--w-start": `${8 + (i / words.length) * 42}%`, "--w-end": `${14 + (i / words.length) * 42}%` } as CSSProperties}>
            {w}{" "}
          </span>
        ))}
      </p>
    </section>
  );
}

/* ------------------------------------------------------------------------------------------ */

/** A wide photo after the solution: the people behind the deals. */
function PhotoBand({ t }: { t: T }) {
  return (
    <section className="px-4 pb-24 sm:px-6 sm:pb-32">
      <Reveal className="relative mx-auto aspect-[4/3] max-w-7xl overflow-hidden rounded-[2.5rem] sm:aspect-[21/9]">
        <Image src={meeting} alt={t("statement.imageAlt")} fill sizes="(min-width: 1280px) 80rem, 100vw" placeholder="blur" className="lp-kenburns object-cover object-[50%_35%]" />
      </Reveal>
    </section>
  );
}

/* ------------------------------------------------------------------------------------------ */

/** One door into each product page. The first two get the wide tiles. */
function ProductTour({ t }: { t: T }) {
  const product = MENU[0];
  return (
    <section className="px-4 pb-24 sm:px-6 sm:pb-32">
      <div className="mx-auto max-w-7xl">
        <SectionHeader eyebrow={t("tour.eyebrow")} title={t("tour.title")} className="max-w-4xl" />
        <ul className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {product.items.map((item, i) => (
            <Reveal as="li" key={item.key} delay={i * 80} className={i < 2 ? "lg:col-span-3" : "lg:col-span-2"}>
              <Link
                href={item.href}
                className={cn("group flex h-full min-h-64 flex-col rounded-[2rem] p-7 text-tile-foreground transition-transform duration-500 hover:-translate-y-1 sm:p-8", item.tone)}
              >
                <div className="flex items-start justify-between">
                  <span className="grid size-12 place-items-center rounded-full bg-tile-icon text-tile-icon-foreground transition-transform duration-500 group-hover:rotate-[-8deg] group-hover:scale-110" aria-hidden>
                    <item.icon className="size-5" />
                  </span>
                  <ArrowUpRight className="size-6 opacity-60 transition-all duration-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" aria-hidden />
                </div>
                <h3 className="mt-auto pt-10 text-2xl font-semibold tracking-tight">{t(`menu.items.${item.key}.title`)}</h3>
                <p className="mt-2 max-w-md text-[15px] leading-relaxed opacity-80">{t(`tour.items.${item.key}`)}</p>
              </Link>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------------------------ */

function Audiences({ t }: { t: T }) {
  const audiences = MENU[1];
  return (
    <section className="bg-canvas/70 px-4 py-24 sm:px-6 sm:py-32">
      <div className="mx-auto max-w-7xl">
        <SectionHeader center eyebrow={t("whoFor.eyebrow")} title={t("whoFor.title")} className="max-w-3xl" />
        <ul className="mt-14 grid gap-4 lg:grid-cols-3">
          {audiences.items.map((item, i) => (
            <Reveal as="li" key={item.key} delay={i * 90}>
              <Link href={item.href} className="group flex h-full flex-col overflow-hidden rounded-[2rem] border border-card-border bg-card shadow-card transition-all duration-500 hover:-translate-y-1 hover:shadow-raised">
                <div className="relative aspect-[16/10] overflow-hidden">
                  <Image
                    src={AUDIENCE_PHOTOS[item.key as keyof typeof AUDIENCE_PHOTOS].src}
                    alt={t(`audienceShared.imageAlt.${item.key}`)}
                    fill
                    sizes="(min-width: 1024px) 26rem, 100vw"
                    placeholder="blur"
                    className={cn("object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105", AUDIENCE_PHOTOS[item.key as keyof typeof AUDIENCE_PHOTOS].position)}
                  />
                  <span className={cn("absolute top-5 left-5 grid size-12 place-items-center rounded-2xl text-tile-foreground shadow-lg", item.tone)} aria-hidden>
                    <item.icon className="size-5" />
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-7 sm:p-8">
                  <p className="text-sm font-medium text-muted-foreground">{t(`menu.items.${item.key}.title`)}</p>
                  <h3 className="mt-2 text-2xl font-semibold tracking-tight">{t(`audience.${item.key}.title`)}</h3>
                  <span className="mt-auto inline-flex items-center gap-1.5 pt-8 text-sm font-semibold">
                    {t("learnMore")}
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
