import { ArrowRight, ArrowUpRight, BriefcaseBusiness, Eye, FileCheck2, Handshake, LifeBuoy, Lock, Mail, MapPin, Scale, ShieldCheck, Users, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getT } from "@/i18n/server";
import { env } from "@/server/env";
import { Related } from "./related";
import { display, Reveal, SectionHeader } from "./shared";

/** Public contact address. Unset (e.g. not configured on the host): the e-mail blocks are hidden. */
const supportEmail = () => env.SUPPORT_EMAIL;

/* ============================================================================================
   About
   ============================================================================================ */

export async function AboutPage() {
  const t = await getT("landing");
  const beliefs: { key: "consent" | "private" | "record" | "decide"; icon: LucideIcon; tone: string }[] = [
    { key: "consent", icon: FileCheck2, tone: "bg-tile-yellow" },
    { key: "private", icon: Lock, tone: "bg-tile-lilac" },
    { key: "record", icon: Scale, tone: "bg-tile-blue" },
    { key: "decide", icon: Eye, tone: "bg-tile-green" },
  ];
  return (
    <>
      <section className="relative px-4 pt-32 pb-16 sm:px-6 sm:pt-44 sm:pb-24">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-0 overflow-hidden">
          <div className="lp-blob absolute -top-40 -left-32 size-[32rem] rounded-full bg-tile-yellow/50 blur-3xl" />
        </div>
        <div className="relative mx-auto max-w-7xl">
          <SectionHeader as="h1" eyebrow={t("about.eyebrow")} title={t("about.title")} subtitle={t("about.subtitle")} className="max-w-4xl" />
        </div>
      </section>

      <section className="px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-12">
          <Reveal className="lg:col-span-5">
            <h2 className={cn(display, "text-[clamp(2rem,4.5vw,3.5rem)] leading-[1]")}>{t("about.problem.title")}</h2>
          </Reveal>
          <div className="grid gap-6 text-lg leading-relaxed text-muted-foreground lg:col-span-7">
            {(["a", "b", "c"] as const).map((k, i) => (
              <Reveal key={k} delay={i * 90} as="p">
                {t(`about.problem.${k}`)}
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-canvas/70 px-4 py-20 sm:px-6 sm:py-28">
        <div className="mx-auto max-w-7xl">
          <SectionHeader eyebrow={t("about.beliefs.eyebrow")} title={t("about.beliefs.title")} className="max-w-3xl" />
          <ul className="mt-12 grid gap-4 sm:grid-cols-2">
            {beliefs.map((b, i) => (
              <Reveal as="li" key={b.key} delay={i * 80} className={cn("rounded-[2rem] p-7 text-tile-foreground sm:p-9", b.tone)}>
                <span className="grid size-12 place-items-center rounded-full bg-tile-icon text-tile-icon-foreground" aria-hidden>
                  <b.icon className="size-5" />
                </span>
                <h3 className="mt-8 text-2xl font-semibold tracking-tight">{t(`about.beliefs.${b.key}.title`)}</h3>
                <p className="mt-2 text-[15px] leading-relaxed opacity-80">{t(`about.beliefs.${b.key}.body`)}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <section className="px-4 py-20 sm:px-6 sm:py-28">
        <div className="mx-auto grid max-w-7xl items-center gap-10 rounded-[2.5rem] bg-primary p-8 text-primary-foreground sm:p-14 lg:grid-cols-2">
          <Reveal>
            <span className="grid size-12 place-items-center rounded-full bg-primary-foreground/10" aria-hidden>
              <MapPin className="size-5" />
            </span>
            <h2 className={cn(display, "mt-8 text-[clamp(2rem,4.5vw,3.5rem)] leading-[1]")}>{t("about.start.title")}</h2>
          </Reveal>
          <Reveal delay={120}>
            <p className="text-lg leading-relaxed opacity-75">{t("about.start.body")}</p>
          </Reveal>
        </div>
      </section>

      <Related t={t} keys={["how", "security", "careers"]} />
    </>
  );
}

/* ============================================================================================
   Careers
   ============================================================================================ */

export async function CareersPage() {
  const t = await getT("landing");
  const email = supportEmail();
  const values: { key: "trust" | "plain" | "recruiters"; icon: LucideIcon; tone: string }[] = [
    { key: "trust", icon: ShieldCheck, tone: "bg-tile-lilac" },
    { key: "plain", icon: Handshake, tone: "bg-tile-yellow" },
    { key: "recruiters", icon: Users, tone: "bg-tile-blue" },
  ];
  return (
    <>
      <section className="px-4 pt-32 pb-16 sm:px-6 sm:pt-44 sm:pb-24">
        <div className="mx-auto max-w-7xl">
          <SectionHeader as="h1" eyebrow={t("careers.eyebrow")} title={t("careers.title")} subtitle={t("careers.subtitle")} className="max-w-4xl" />
        </div>
      </section>

      <section className="px-4 pb-16 sm:px-6 sm:pb-24">
        <div className="mx-auto max-w-7xl">
          <h2 className="text-sm font-medium text-muted-foreground">{t("careers.values.title")}</h2>
          <ul className="mt-5 grid gap-4 md:grid-cols-3">
            {values.map((v, i) => (
              <Reveal as="li" key={v.key} delay={i * 80} className={cn("rounded-[2rem] p-7 text-tile-foreground sm:p-8", v.tone)}>
                <span className="grid size-12 place-items-center rounded-full bg-tile-icon text-tile-icon-foreground" aria-hidden>
                  <v.icon className="size-5" />
                </span>
                <h3 className="mt-8 text-xl font-semibold tracking-tight">{t(`careers.values.${v.key}.title`)}</h3>
                <p className="mt-2 text-[15px] leading-relaxed opacity-80">{t(`careers.values.${v.key}.body`)}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <section className="px-4 pb-24 sm:px-6 sm:pb-32">
        <Reveal className="mx-auto flex max-w-7xl flex-col gap-6 rounded-[2rem] border border-card-border bg-card p-8 shadow-card sm:p-10 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-muted" aria-hidden>
              <BriefcaseBusiness className="size-5" />
            </span>
            <div>
              <h2 className="text-2xl font-semibold tracking-tight">{t("careers.open.title")}</h2>
              <p className="mt-1.5 max-w-xl text-[15px] leading-relaxed text-muted-foreground">{t(email ? "careers.open.body" : "careers.open.bodyNoEmail")}</p>
            </div>
          </div>
          {email ? (
            <Button asChild size="lg" className="group h-12 shrink-0 px-6">
              <a href={`mailto:${email}?subject=${encodeURIComponent(t("careers.open.subject"))}`}>
                {t("careers.open.cta")}
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
              </a>
            </Button>
          ) : null}
        </Reveal>
      </section>

      <Related t={t} keys={["about", "how", "contact"]} />
    </>
  );
}

/* ============================================================================================
   Contact
   ============================================================================================ */

export async function ContactPage() {
  const t = await getT("landing");
  const email = supportEmail();
  const reasons: { key: "sales" | "support" | "privacy"; icon: LucideIcon; tone: string }[] = [
    { key: "sales", icon: Handshake, tone: "bg-tile-yellow" },
    { key: "support", icon: LifeBuoy, tone: "bg-tile-blue" },
    { key: "privacy", icon: ShieldCheck, tone: "bg-tile-lilac" },
  ];
  return (
    <>
      <section className="px-4 pt-32 pb-16 sm:px-6 sm:pt-44 sm:pb-24">
        <div className="mx-auto max-w-7xl">
          <SectionHeader as="h1" eyebrow={t("contact.eyebrow")} title={t("contact.title")} subtitle={t("contact.subtitle")} className="max-w-4xl" />
          {email ? (
            <Reveal delay={220}>
              <a href={`mailto:${email}`} className="group mt-10 inline-flex items-center gap-3 rounded-full border border-card-border bg-card py-2 pr-5 pl-2 text-lg font-medium shadow-card transition-shadow hover:shadow-raised">
                <span className="grid size-10 place-items-center rounded-full bg-primary text-primary-foreground" aria-hidden>
                  <Mail className="size-4" />
                </span>
                {email}
                <ArrowUpRight className="size-4 opacity-60 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" aria-hidden />
              </a>
            </Reveal>
          ) : null}
        </div>
      </section>

      <section className="px-4 pb-24 sm:px-6 sm:pb-32">
        <ul className="mx-auto grid max-w-7xl gap-4 md:grid-cols-3">
          {reasons.map((r, i) => (
            <Reveal as="li" key={r.key} delay={i * 80} className={cn("flex flex-col rounded-[2rem] p-7 text-tile-foreground sm:p-8", r.tone)}>
              <span className="grid size-12 place-items-center rounded-full bg-tile-icon text-tile-icon-foreground" aria-hidden>
                <r.icon className="size-5" />
              </span>
              <h2 className="mt-8 text-xl font-semibold tracking-tight">{t(`contact.reasons.${r.key}.title`)}</h2>
              <p className="mt-2 flex-1 text-[15px] leading-relaxed opacity-80">{t(`contact.reasons.${r.key}.body`)}</p>
              {email ? (
                <a href={`mailto:${email}?subject=${encodeURIComponent(t(`contact.reasons.${r.key}.subject`))}`} className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold">
                  {t("contact.write")}
                  <ArrowRight className="size-4" aria-hidden />
                </a>
              ) : null}
            </Reveal>
          ))}
        </ul>
      </section>

      <Related t={t} keys={["faq", "security", "about"]} />
    </>
  );
}
