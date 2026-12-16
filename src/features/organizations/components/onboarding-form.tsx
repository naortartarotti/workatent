"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { Pencil } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/shared/form-field";
import { FormMessage } from "@/components/shared/form-message";
import { NativeSelect } from "@/components/shared/native-select";
import { cn } from "@/lib/utils";
import { createOrganization } from "../actions";
import { ONBOARDING_CURRENCIES, slugify, workspaceStepSchema } from "../schemas";
import { Combobox } from "@/components/shared/combobox";
import { useCountryOptions } from "@/components/shared/location-fields";
import { currencyForCountry } from "@/lib/money/currency";
import { useGlobalT, useT } from "@/i18n/client";
import { translateMarked } from "@/i18n/translate";
import { useRouter } from "next/navigation";
import { AcceptanceBlock, type AcceptanceTexts, type AcceptanceVersion } from "@/features/network-rules/components/acceptance-block";
import type { RulesLocale } from "@/features/network-rules/domain";
import { Alert } from "@/components/ui/alert";

/** N10 (BR-5, BR-6): the current rules version for the onboarding step, rendered on the server. Null = none published. */
export type OnboardingRules = { version: AcceptanceVersion; texts: AcceptanceTexts; defaultLocale: RulesLocale; locales: RulesLocale[]; historyHref: string } | null;

type Data = { name: string; slug: string; country: string; currency: string };

export const SPECIALTIES = ["software", "data", "product", "design", "sales", "finance", "healthcare", "executive"] as const;
export const REGIONS = ["northAmerica", "latam", "europe", "ukIreland", "mena", "apac", "remoteWorld"] as const;

/**
 * One screen: organization name, country, then the Network Rules with both statements (N10 BR-6).
 * The workspace URL and currency are derived from the name and country and sit behind "Edit".
 * The recruiter profile (headline, specialties, regions) is filled in later, under Profile.
 */
export function OnboardingForm({ firstName, defaultCountry = "", rules = null }: { firstName?: string; defaultCountry?: string; rules?: OnboardingRules }) {
  const t = useT("onboarding");
  const tg = useGlobalT();
  const tc = useT("common");
  const tn = useT("network");
  const router = useRouter();
  const [state, action, pending] = useActionState(createOrganization, null);
  const [, start] = useTransition();
  const [data, setData] = useState<Data>({ name: "", slug: "", country: defaultCountry, currency: defaultCountry ? currencyForCountry(defaultCountry) : "USD" });
  const { options: countries, loading: countriesLoading } = useCountryOptions();
  const [currencyTouched, setCurrencyTouched] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);
  const [editDerived, setEditDerived] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const fieldsRef = useRef<HTMLDivElement>(null);
  const [rulesAlert, setRulesAlert] = useState<string | null>(null);
  const [rulesKey, setRulesKey] = useState(0);
  const set = <K extends keyof Data>(k: K, v: Data[K]) => setData((d) => ({ ...d, [k]: v }));

  // Bumped whenever field errors are shown; the effect then focuses the first invalid field.
  const [errorTick, setErrorTick] = useState(0);
  const showFieldErrors = (fe: Record<string, string[] | undefined>) => {
    setErrors(fe);
    if (fe.slug) setEditDerived(true);
    setErrorTick((n) => n + 1);
  };
  useEffect(() => {
    if (errorTick) fieldsRef.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [errorTick]);

  const [handled, setHandled] = useState(state);
  if (state !== handled) {
    setHandled(state);
    if (state && !state.ok && state.fieldErrors && (state.fieldErrors.slug || state.fieldErrors.name || state.fieldErrors.country)) {
      // e.g. the workspace URL is taken: open the field and send the user back to fix it.
      showFieldErrors(state.fieldErrors);
    } else if (state && !state.ok && (state.code === "rules_version_changed" || state.code === "rules_acceptance_required")) {
      // The version changed (or the acceptance was missing): boxes unticked, newly current version reloaded.
      setRulesAlert(state.code === "rules_version_changed" ? tn("accept.versionChanged") : tn("accept.required"));
      setRulesKey((k) => k + 1);
      router.refresh();
    }
  }

  // Both statements are ticked: check the organization fields, then create it with the acceptances in one call.
  const create = (locale: RulesLocale) => {
    if (!rules) return;
    const r = workspaceStepSchema.safeParse(data);
    if (!r.success) {
      const fe: Record<string, string[] | undefined> = Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), [translateMarked(tg, i.message)]]));
      // The URL is derived from the name: while the name is the problem, don't blame a URL the user never typed.
      if (fe.name && !slugTouched) delete fe.slug;
      showFieldErrors(fe);
      return;
    }
    setErrors({});
    setRulesAlert(null);
    const fd = new FormData();
    (["name", "slug", "country", "currency"] as const).forEach((k) => fd.set(k, data[k]));
    fd.set("rulesVersionId", rules.version.id);
    fd.set("rulesLocale", locale);
    fd.set("acceptOrg", "true");
    fd.set("acceptMember", "true");
    start(() => action(fd));
  };

  const otherError = state && !state.ok && !state.fieldErrors?.slug && !state.fieldErrors?.name && !state.fieldErrors?.country && state.code !== "rules_version_changed" && state.code !== "rules_acceptance_required";

  return (
    <div className="grid gap-7">
      <div className="grid gap-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">{firstName ? t("titles.companyNamed", { name: firstName }) : t("titles.company")}</h1>
        <p className="text-[15px] text-muted-foreground">{t("titles.companyDescription")}</p>
      </div>

      <div ref={fieldsRef} className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_220px]">
          <FormField id="name" label={t("workspace.agencyName")} error={errors.name} required>
            <Input
              id="name"
              autoFocus
              value={data.name}
              placeholder={t("workspace.agencyPlaceholder")}
              onChange={(e) => { setErrors((x) => ({ ...x, name: undefined, slug: slugTouched ? x.slug : undefined })); setData((d) => ({ ...d, name: e.target.value, slug: slugTouched ? d.slug : slugify(e.target.value) })); }}
              aria-invalid={!!errors.name}
            />
          </FormField>
          <FormField id="country" label={t("workspace.country")} error={errors.country} required>
            <Combobox
              id="country"
              name="country-picker"
              value={data.country}
              options={countries}
              loading={countriesLoading}
              invalid={!!errors.country}
              placeholder={t("workspace.countryPlaceholder")}
              searchPlaceholder={tc("location.search")}
              emptyText={tc("location.noResults")}
              onChange={(v) => setData((d) => ({ ...d, country: v, currency: currencyTouched || !v ? d.currency : currencyForCountry(v) }))}
            />
          </FormField>
        </div>

        {editDerived ? (
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_220px]">
            <FormField id="slug" label={t("workspace.url")} error={errors.slug} hint={t("workspace.urlHint")} required>
              <div className={cn("flex h-10 items-center overflow-hidden rounded-xl border border-input bg-background focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50", errors.slug && "border-danger")}>
                <span className="shrink-0 border-r border-input bg-muted px-3 text-sm leading-10 text-muted-foreground">workatent.app/workspace/</span>
                <input
                  id="slug"
                  value={data.slug}
                  onChange={(e) => { setSlugTouched(true); setErrors((x) => ({ ...x, slug: undefined })); set("slug", slugify(e.target.value)); }}
                  aria-invalid={!!errors.slug}
                  className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm outline-none"
                />
              </div>
            </FormField>
            <FormField id="currency" label={t("workspace.currency")} hint={t("workspace.currencyHint")}>
              <NativeSelect id="currency" value={data.currency} onChange={(e) => { setCurrencyTouched(true); set("currency", e.target.value); }}>
                {ONBOARDING_CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </NativeSelect>
            </FormField>
          </div>
        ) : (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
            <span className="min-w-0 break-all">{t("workspace.derived", { url: `workatent.app/workspace/${data.slug || "…"}`, currency: data.currency })}</span>
            <Button type="button" variant="ghost" size="sm" onClick={() => setEditDerived(true)}><Pencil className="size-3.5" aria-hidden /> {tg("common.actions.edit")}</Button>
          </p>
        )}
      </div>

      {otherError ? <FormMessage state={state} /> : null}

      <div className="grid gap-4 border-t border-border pt-6">
        <p className="text-sm text-muted-foreground">{t("titles.rulesDescription")}</p>
        {rules ? (
          <AcceptanceBlock
            key={`${rules.version.id}-${rulesKey}`}
            variant="onboarding"
            orgName={data.name.trim() || t("workspace.yourOrganization")}
            version={rules.version}
            texts={rules.texts}
            defaultLocale={rules.defaultLocale}
            locales={rules.locales}
            needOrg
            supportEmail={null}
            historyHref={rules.historyHref}
            continueLabel={pending ? t("review.creating") : t("review.create")}
            pending={pending}
            alert={rulesAlert}
            onContinue={create}
          />
        ) : (
          <Alert tone="neutral" className="px-4">{tn("accept.noVersion")}</Alert>
        )}
      </div>
    </div>
  );
}
