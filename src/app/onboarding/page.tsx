import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { OnboardingForm, type OnboardingRules } from "@/features/organizations/components/onboarding-form";
import type { AcceptanceTexts } from "@/features/network-rules/components/acceptance-block";
import { createClient } from "@/server/supabase/server";
import { getRulesVersions } from "@/features/network-rules/queries";
import { acceptanceLocales, acceptanceVersion, defaultLocaleFor, getRulesVersionTexts } from "@/features/network-rules/page-data";
import { listMemberships, requireUser } from "@/server/auth/context";
import { getT } from "@/i18n/server";
import recruiter from "@/features/landing/assets/recruiter.jpg";

export async function generateMetadata() {
  return { title: (await getT("onboarding"))("metaTitle") };
}

export default async function OnboardingPage({ searchParams }: PageProps<"/onboarding">) {
  const user = await requireUser();
  // Platform admins don't create or join organizations: their whole access is /admin.
  if (user.isPlatformAdmin) redirect("/admin");
  const sp = await searchParams;
  const memberships = await listMemberships();
  if (memberships.length > 0 && sp.new !== "1") redirect(`/workspace/${memberships[0].slug}/overview`);
  const t = await getT("onboarding");
  // A starting guess for the agency's country from the browser's language ("pt-BR" → BR). Editable.
  const lang = (await headers()).get("accept-language")?.split(",")[0]?.trim() ?? "";
  let country = "";
  try {
    country = (lang && new Intl.Locale(lang).maximize().region) || "";
  } catch {}
  // N10 (BR-5, BR-6): the current Network Rules version for the Rules step. No org yet, so the
  // Québec proxy is the UI locale (Q-D3). None published → the step shows "not available" and blocks.
  const db = await createClient();
  const { current } = await getRulesVersions(db);
  let rules: OnboardingRules = null;
  if (current) {
    // The text itself is read on /network-rules (new tab); the form only needs which locales exist.
    const texts: AcceptanceTexts = Object.fromEntries((await getRulesVersionTexts(db, current.id)).map((r) => [r.locale, { text: null, toc: null, changeSummary: r.change_summary }]));
    const defaultLocale = await defaultLocaleFor(null);
    rules = {
      version: acceptanceVersion({ id: current.id, label: current.label, effectiveAt: current.effective_at, type: current.type, legalReason: current.legal_reason }),
      texts,
      defaultLocale,
      locales: acceptanceLocales(defaultLocale, texts),
      historyHref: `/network-rules?from=${encodeURIComponent("/onboarding?new=1")}`,
    };
  }
  return (
    <AuthShell image={recruiter} footer={t("footer")}>
      <OnboardingForm firstName={user.fullName ? user.fullName.split(" ")[0] : undefined} defaultCountry={/^[A-Z]{2}$/.test(country) ? country : ""} rules={rules} />
    </AuthShell>
  );
}
