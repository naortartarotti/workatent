import { BadgeCheck, CircleDashed, CircleSlash, ClipboardPaste, Code2, EyeOff, Filter, FileSpreadsheet, ListOrdered, Sparkles, Upload, UserRoundSearch, type LucideIcon } from "lucide-react";
import { CONNECTORS } from "@/features/connectors/catalog";
import { WEIGHTS, STRONG_THRESHOLD, POTENTIAL_THRESHOLD } from "@/features/matching/domain/engine";
import { cn } from "@/lib/utils";
import { getT } from "@/i18n/server";
import { ScoreBadge } from "./score-badge";
import { Related } from "./related";
import { Reveal, SectionHeader, type T } from "./shared";

/* ============================================================================================
   Matching
   ============================================================================================ */

export async function MatchingPage() {
  const t = await getT("landing");
  return (
    <>
      <section className="px-4 pt-32 pb-16 sm:px-6 sm:pt-44 sm:pb-24">
        <div className="mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-12">
          <SectionHeader as="h1" eyebrow={t("matching.eyebrow")} title={t("matching.title")} subtitle={t("matching.subtitle")} className="lg:col-span-7" />
          <Reveal delay={150} className="lg:col-span-5">
            <MatchMock t={t} />
          </Reveal>
        </div>
      </section>
      <Stages t={t} />
      <Signals t={t} />
      <Bands t={t} />
      <BothWays t={t} />
      <Related t={t} keys={["how", "integrations", "security"]} />
    </>
  );
}

function MatchMock({ t }: { t: T }) {
  const rows = ["skills", "seniority", "location"] as const;
  return (
    <div className="mx-auto max-w-md rotate-[1.5deg] rounded-[2.25rem] border border-card-border bg-card p-6 shadow-hero transition-transform duration-700 hover:rotate-0 sm:p-7">
      <div className="flex items-center gap-4">
        <ScoreBadge score={82} />
        <div>
          <p className="flex items-center gap-1.5 text-xs font-medium text-success">
            <Sparkles className="size-3.5" aria-hidden /> {t("hero.card.matchLabel")}
          </p>
          <p className="font-semibold tracking-tight">{t("matching.mock.job")}</p>
        </div>
      </div>
      <p className="mt-6 text-xs font-medium tracking-wide text-muted-foreground uppercase">{t("matching.mock.why")}</p>
      <ul className="mt-3 grid gap-2.5">
        {rows.map((r) => (
          <li key={r} className="flex items-start gap-3 rounded-2xl bg-muted/50 p-3 text-sm">
            <BadgeCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
            <span>
              <span className="font-medium">{t(`matching.signals.${r}`)}</span>
              <span className="text-muted-foreground"> · {t(`matching.mock.rows.${r}`)}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-muted-foreground">{t("illustrative")}</p>
    </div>
  );
}

function Stages({ t }: { t: T }) {
  const stages: { key: "one" | "two"; icon: LucideIcon; tone: string }[] = [
    { key: "one", icon: Filter, tone: "bg-tile-yellow" },
    { key: "two", icon: ListOrdered, tone: "bg-tile-blue" },
  ];
  return (
    <section className="px-4 py-16 sm:px-6 sm:py-24">
      <div className="mx-auto max-w-7xl">
        <SectionHeader eyebrow={t("matching.stages.eyebrow")} title={t("matching.stages.title")} className="max-w-3xl" />
        <ol className="mt-12 grid gap-4 md:grid-cols-2">
          {stages.map((s, i) => (
            <Reveal as="li" key={s.key} delay={i * 100} className={cn("rounded-[2rem] p-7 text-tile-foreground sm:p-9", s.tone)}>
              <div className="flex items-center justify-between">
                <span className="grid size-12 place-items-center rounded-full bg-tile-icon text-tile-icon-foreground" aria-hidden>
                  <s.icon className="size-5" />
                </span>
                <span className="text-5xl font-semibold tracking-tight opacity-25 tabular-nums">0{i + 1}</span>
              </div>
              <h3 className="mt-10 text-2xl font-semibold tracking-tight">{t(`matching.stages.${s.key}.title`)}</h3>
              <p className="mt-2 text-[15px] leading-relaxed opacity-80">{t(`matching.stages.${s.key}.body`)}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** The real weights from the matching engine, so the page can't drift from the product. */
function Signals({ t }: { t: T }) {
  const entries = Object.entries(WEIGHTS) as [keyof typeof WEIGHTS, number][];
  const max = Math.max(...entries.map(([, w]) => w));
  return (
    <section className="bg-canvas/70 px-4 py-20 sm:px-6 sm:py-28">
      <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-12">
        <SectionHeader eyebrow={t("matching.weights.eyebrow")} title={t("matching.weights.title")} subtitle={t("matching.weights.subtitle")} className="lg:col-span-5" />
        <Reveal delay={120} className="rounded-[2rem] border border-card-border bg-card p-7 shadow-card sm:p-9 lg:col-span-7">
          <ul className="grid gap-5">
            {entries.map(([key, weight]) => (
              <li key={key}>
                <div className="flex items-baseline justify-between gap-4">
                  <span className="font-medium">{t(`matching.signals.${key}`)}</span>
                  <span className="text-sm text-muted-foreground tabular-nums">{t("matching.weights.points", { points: String(weight) })}</span>
                </div>
                <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-chart-bar" style={{ width: `${(weight / max) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}

function Bands({ t }: { t: T }) {
  const bands: { key: "strong" | "partial" | "none"; icon: LucideIcon; tone: string; range: string }[] = [
    { key: "strong", icon: BadgeCheck, tone: "bg-success-soft text-success", range: `${STRONG_THRESHOLD}–100` },
    { key: "partial", icon: CircleDashed, tone: "bg-attention-soft text-attention", range: `${POTENTIAL_THRESHOLD}–${STRONG_THRESHOLD - 1}` },
    { key: "none", icon: CircleSlash, tone: "bg-muted text-muted-foreground", range: `< ${POTENTIAL_THRESHOLD}` },
  ];
  return (
    <section className="px-4 py-20 sm:px-6 sm:py-28">
      <div className="mx-auto max-w-7xl">
        <SectionHeader eyebrow={t("matching.bands.eyebrow")} title={t("matching.bands.title")} className="max-w-3xl" />
        <ul className="mt-12 grid gap-4 md:grid-cols-3">
          {bands.map((b, i) => (
            <Reveal as="li" key={b.key} delay={i * 90} className="rounded-[2rem] border border-card-border bg-card p-7 shadow-card">
              <div className="flex items-center justify-between">
                <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium", b.tone)}>
                  <b.icon className="size-4" aria-hidden /> {t(`matching.bands.${b.key}.title`)}
                </span>
                <span className="text-sm text-muted-foreground tabular-nums">{b.range}</span>
              </div>
              <p className="mt-6 text-[15px] leading-relaxed text-muted-foreground">{t(`matching.bands.${b.key}.body`)}</p>
            </Reveal>
          ))}
        </ul>
        <Reveal delay={200}>
          <p className="mt-8 max-w-3xl text-lg text-muted-foreground">{t("matching.bands.note")}</p>
        </Reveal>
      </div>
    </section>
  );
}

function BothWays({ t }: { t: T }) {
  const sides: { key: "owner" | "job"; icon: LucideIcon; tone: string }[] = [
    { key: "owner", icon: UserRoundSearch, tone: "bg-tile-yellow" },
    { key: "job", icon: EyeOff, tone: "bg-tile-lilac" },
  ];
  return (
    <section className="px-4 pb-20 sm:px-6 sm:pb-28">
      <div className="mx-auto max-w-7xl">
        <SectionHeader eyebrow={t("matching.both.eyebrow")} title={t("matching.both.title")} className="max-w-3xl" />
        <ul className="mt-12 grid gap-4 md:grid-cols-2">
          {sides.map((s, i) => (
            <Reveal as="li" key={s.key} delay={i * 100} className={cn("rounded-[2rem] p-7 text-tile-foreground sm:p-9", s.tone)}>
              <span className="grid size-12 place-items-center rounded-full bg-tile-icon text-tile-icon-foreground" aria-hidden>
                <s.icon className="size-5" />
              </span>
              <h3 className="mt-8 text-2xl font-semibold tracking-tight">{t(`matching.both.${s.key}.title`)}</h3>
              <p className="mt-2 text-[15px] leading-relaxed opacity-80">{t(`matching.both.${s.key}.body`)}</p>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ============================================================================================
   Import & integrations
   ============================================================================================ */

export async function IntegrationsPage() {
  const t = await getT("landing");
  const methods: { key: "files" | "resumes" | "jobs"; icon: LucideIcon; tone: string }[] = [
    { key: "files", icon: FileSpreadsheet, tone: "bg-tile-yellow" },
    { key: "resumes", icon: Upload, tone: "bg-tile-green" },
    { key: "jobs", icon: ClipboardPaste, tone: "bg-tile-blue" },
  ];
  const connectors = CONNECTORS.filter((c) => c.status === "available");
  return (
    <>
      <section className="px-4 pt-32 pb-16 sm:px-6 sm:pt-44 sm:pb-20">
        <div className="mx-auto max-w-7xl">
          <SectionHeader as="h1" eyebrow={t("integrations.eyebrow")} title={t("integrations.title")} subtitle={t("integrations.subtitle")} className="max-w-4xl" />
          <ul className="mt-14 grid gap-4 md:grid-cols-3">
            {methods.map((m, i) => (
              <Reveal as="li" key={m.key} delay={i * 90} className={cn("flex flex-col rounded-[2rem] p-7 text-tile-foreground sm:p-8", m.tone)}>
                <span className="grid size-12 place-items-center rounded-full bg-tile-icon text-tile-icon-foreground" aria-hidden>
                  <m.icon className="size-5" />
                </span>
                <h2 className="mt-10 text-2xl font-semibold tracking-tight">{t(`integrations.methods.${m.key}.title`)}</h2>
                <p className="mt-2 text-[15px] leading-relaxed opacity-80">{t(`integrations.methods.${m.key}.body`)}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-canvas/70 px-4 py-20 sm:px-6 sm:py-28">
        <div className="mx-auto max-w-7xl">
          <SectionHeader eyebrow={t("integrations.connectors.eyebrow")} title={t("integrations.connectors.title")} subtitle={t("integrations.connectors.subtitle")} className="max-w-3xl" />
          <ul className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {connectors.map((c, i) => (
              <Reveal as="li" key={c.id} delay={i * 50} className="flex items-center gap-4 rounded-[1.5rem] border border-card-border bg-card p-4 shadow-card">
                <span className={cn("grid size-12 shrink-0 place-items-center rounded-2xl text-sm font-semibold", c.tone)} aria-hidden>
                  {c.monogram}
                </span>
                <span>
                  <span className="block font-semibold tracking-tight">{c.name}</span>
                  <span className="block text-sm text-muted-foreground">
                    {c.entities.length > 1 ? t("integrations.connectors.both") : t(`integrations.connectors.${c.entities[0]}`)}
                  </span>
                </span>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <section className="px-4 py-20 sm:px-6 sm:py-28">
        <div className="mx-auto grid max-w-7xl gap-4 md:grid-cols-2">
          <Reveal className="rounded-[2rem] bg-primary p-8 text-primary-foreground sm:p-10">
            <span className="grid size-12 place-items-center rounded-full bg-primary-foreground/10" aria-hidden>
              <Code2 className="size-5" />
            </span>
            <h2 className="mt-10 text-3xl font-semibold tracking-tight">{t("integrations.api.title")}</h2>
            <p className="mt-3 max-w-md text-[15px] leading-relaxed opacity-70">{t("integrations.api.body")}</p>
          </Reveal>
          <Reveal delay={100} className="rounded-[2rem] border border-card-border bg-card p-8 shadow-card sm:p-10">
            <h2 className="text-3xl font-semibold tracking-tight">{t("integrations.ats.title")}</h2>
            <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted-foreground">{t("integrations.ats.body")}</p>
          </Reveal>
        </div>
      </section>

      <Related t={t} keys={["matching", "how", "agencies"]} />
    </>
  );
}
