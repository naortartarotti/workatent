import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Logo } from "@/components/layout/logo";
import { getT } from "@/i18n/server";
import { isComingSoon } from "@/lib/coming-soon";

// Pre-launch placeholder. The proxy rewrites every page here while COMING_SOON=true;
// with the gate off this route doesn't exist.
export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT("comingSoon"))("metaTitle"), robots: { index: false, follow: false } };
}

export default async function ComingSoonPage() {
  if (!isComingSoon()) notFound();
  const t = await getT("comingSoon");
  return (
    <main className="flex min-h-dvh flex-col px-4 py-8 sm:px-8">
      <header>
        <Logo />
      </header>
      <section className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center text-center">
        <span className="rounded-full bg-tile-yellow px-3 py-1 text-xs font-semibold uppercase tracking-wide text-tile-foreground">
          {t("eyebrow")}
        </span>
        <h1 className="mt-6 text-balance text-4xl font-semibold tracking-tight sm:text-5xl">{t("title")}</h1>
        <p className="mt-4 text-pretty text-lg text-muted-foreground">{t("body")}</p>
      </section>
    </main>
  );
}
