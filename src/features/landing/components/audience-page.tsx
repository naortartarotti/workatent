import Image from "next/image";
import { Check, CircleAlert } from "lucide-react";
import { AUDIENCE_PHOTOS } from "../audience-photos";
import { MarketingLink as Link } from "./marketing-link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getT } from "@/i18n/server";
import { Related } from "./related";
import { MENU, Reveal, SectionHeader, type PageKey } from "./shared";

export type AudienceKey = "independent" | "agencies" | "hiring";

const RELATED: Record<AudienceKey, readonly PageKey[]> = {
  independent: ["matching", "security", "commissions"],
  agencies: ["integrations", "how", "commissions"],
  hiring: ["matching", "how", "security"],
};

const ITEMS = ["a", "b", "c"] as const;

/** One page per audience: their pains, what Workatent changes for them, and where to read more. */
export async function AudiencePage({ audience }: { audience: AudienceKey }) {
  const t = await getT("landing");
  const item = MENU[1].items.find((i) => i.key === audience)!;
  const photo = AUDIENCE_PHOTOS[audience];
  return (
    <>
      <section className="relative px-4 pt-32 pb-16 sm:px-6 sm:pt-44 sm:pb-24">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-0 overflow-hidden">
          <div className={cn("lp-blob absolute -top-40 right-[-8rem] size-[30rem] rounded-full opacity-60 blur-3xl", item.tone)} />
        </div>
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <SectionHeader as="h1" eyebrow={t(`menu.items.${audience}.title`)} title={t(`audience.${audience}.title`)} subtitle={t(`audience.${audience}.subtitle`)} className="max-w-4xl" />
            <Reveal delay={240}>
              <Button asChild size="lg" className="group mt-10 h-14 px-8 text-base">
                <Link href="/sign-up">
                  {t("hero.primary")}
                  <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" aria-hidden />
                </Link>
              </Button>
            </Reveal>
          </div>
          <Reveal delay={160} className="relative aspect-[4/3] overflow-hidden rounded-[2.5rem] shadow-raised lg:col-span-5 lg:aspect-[4/5]">
            <Image src={photo.src} alt={t(`audienceShared.imageAlt.${audience}`)} fill priority sizes="(min-width: 1024px) 32rem, 100vw" placeholder="blur" className={cn("object-cover", photo.position)} />
          </Reveal>
        </div>
      </section>

      <section className="px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-4 lg:grid-cols-2">
          <Reveal className="rounded-[2rem] border border-card-border bg-card p-7 shadow-card sm:p-10">
            <h2 className="text-sm font-medium text-muted-foreground">{t("audienceShared.today")}</h2>
            <ul className="mt-6 grid gap-6">
              {ITEMS.map((k) => (
                <li key={k} className="flex gap-4">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-attention-soft text-attention" aria-hidden>
                    <CircleAlert className="size-4" />
                  </span>
                  <span>
                    <span className="block text-lg font-semibold tracking-tight">{t(`audience.${audience}.pains.${k}.title`)}</span>
                    <span className="mt-1 block text-[15px] leading-relaxed text-muted-foreground">{t(`audience.${audience}.pains.${k}.body`)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={120} className={cn("rounded-[2rem] p-7 text-tile-foreground sm:p-10", item.tone)}>
            <h2 className="text-sm font-medium opacity-75">{t("audienceShared.withWorkatent")}</h2>
            <ul className="mt-6 grid gap-6">
              {ITEMS.map((k) => (
                <li key={k} className="flex gap-4">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-tile-icon text-tile-icon-foreground" aria-hidden>
                    <Check className="size-4" strokeWidth={3} />
                  </span>
                  <span>
                    <span className="block text-lg font-semibold tracking-tight">{t(`audience.${audience}.gains.${k}.title`)}</span>
                    <span className="mt-1 block text-[15px] leading-relaxed opacity-80">{t(`audience.${audience}.gains.${k}.body`)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      <Related t={t} keys={RELATED[audience]} />
    </>
  );
}
