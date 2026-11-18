import { getT } from "@/i18n/server";
import { Related } from "./related";
import { Reveal, SectionHeader } from "./shared";
import { SplitCalculator } from "./split-calculator";

export async function CalculatorPage() {
  const t = await getT("landing");
  return (
    <>
      <section className="px-4 pt-32 pb-20 sm:px-6 sm:pt-44 sm:pb-28">
        <div className="mx-auto max-w-7xl">
          <SectionHeader as="h1" eyebrow={t("menu.items.calculator.title")} title={t("calculator.title")} subtitle={t("calculator.subtitle")} className="max-w-4xl" />
          <Reveal delay={200} className="mt-14">
            <SplitCalculator />
          </Reveal>
        </div>
      </section>
      <Related t={t} keys={["commissions", "how", "faq"]} />
    </>
  );
}
