"use client";

import { SUPPORTED_CURRENCIES } from "@/lib/money/currency";
import { ActionForm } from "@/components/shared/action-form";

import { useActionState, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  BadgeCheck, Building2, Check, ChevronDown, CircleSlash, Contact, Globe, House, Laptop, Link2, Mail, Map, MapPin, Minus, NotebookPen,
  PencilLine, Phone, Plane, PlaneTakeoff, Plus, ShieldCheck, Shuffle, Sparkles, UserRound, Wallet, type LucideIcon,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/shared/form-field";
import { LocationFields } from "@/components/shared/location-fields";
import { CountryMultiSelect } from "@/components/shared/country-multi-select";
import { SubmitButton } from "@/components/shared/submit-button";
import { FormMessage } from "@/components/shared/form-message";
import { Panel } from "@/components/shared/card";
import { TagInput } from "@/features/organizations/components/tag-input";
import type { ActionResult } from "@/lib/actions/result";
import { ARRANGEMENT, LEGAL_BASIS, SENIORITY } from "@/lib/labels";
import { NativeSelect } from "@/components/shared/native-select";
import { cn } from "@/lib/utils";
import { TONE, type Tone } from "@/components/shared/tones";
import { useGlobalT, useT } from "@/i18n/client";

const CURRENCIES = SUPPORTED_CURRENCIES;
const LANGUAGE_SUGGESTIONS = ["english", "french", "portuguese", "spanish"];
const TRAVEL = ["none", "occasional", "frequent"] as const;
const RELOCATION = ["none", "region", "country", "international"] as const;

const ARRANGEMENT_ICON: Record<keyof typeof ARRANGEMENT, LucideIcon> = { remote: Laptop, hybrid: Shuffle, onsite: Building2 };
const TRAVEL_ICON: Record<(typeof TRAVEL)[number], LucideIcon> = { none: House, occasional: Plane, frequent: PlaneTakeoff };
const RELOCATION_ICON: Record<(typeof RELOCATION)[number], LucideIcon> = { none: House, region: MapPin, country: Map, international: Globe };

export type CandidateDefaults = Partial<{
  fullName: string;
  email: string;
  phone: string;
  headline: string;
  summary: string;
  locationCity: string;
  locationRegion: string;
  locationCountry: string;
  openToRelocation: boolean;
  linkedinUrl: string;
  postalCode: string;
  travelAvailability: string;
  relocationScope: string;
  relocationDestinations: string;
  hasPassport: string;
  passportCountries: string;
  workAuthorization: string;
  workArrangements: string[];
  seniority: string;
  yearsExperience: string;
  skills: string;
  languages: string;
  tags: string;
  salaryMin: string;
  salaryMax: string;
  salaryCurrency: string;
  availableFrom: string;
  notes: string;
  source: string;
  sourceDetail: string;
  privacyNoticeGiven: boolean;
}>;

const splitList = (s?: string) =>
  (s ?? "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);

const CHIP_BASE =
  "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 active:scale-[0.97]";
const chip = (active: boolean, tone: Tone) => cn(CHIP_BASE, active ? TONE[tone].selected : TONE[tone].idle);

type Option = { value: string; label: string; icon?: LucideIcon };

function ChipContent({ o, active }: { o: Option; active: boolean }) {
  const Icon = active ? Check : o.icon;
  return (
    <>
      {Icon ? <Icon className="size-3.5" aria-hidden /> : null}
      {o.label}
    </>
  );
}

/** Input with a leading icon; the icon carries the meaning, so the label is announced but not shown. */
function IconInput({ icon: Icon, label, error, hint, ...props }: { icon: LucideIcon; label: string; error?: string | string[]; hint?: string } & React.ComponentProps<typeof Input>) {
  const msg = Array.isArray(error) ? error[0] : error;
  return (
    <div className="grid content-start gap-1">
      <div className="relative">
        <Icon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input {...props} aria-label={label} placeholder={props.placeholder ?? label} aria-invalid={msg ? true : undefined} className="pl-9" />
      </div>
      {msg ? <p role="alert" className="text-xs font-medium text-danger">{msg}</p> : hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

/** Single-choice pills backed by a hidden input. Clicking the active pill clears it when `clearable`. */
function ChoiceChips({
  name,
  label,
  options,
  defaultValue,
  clearable,
  tone = "neutral",
  onValueChange,
}: {
  name: string;
  label: string;
  options: Option[];
  defaultValue?: string;
  clearable?: boolean;
  tone?: Tone;
  onValueChange?: (v: string) => void;
}) {
  const [value, setValueState] = useState(defaultValue ?? "");
  const setValue = (v: string) => {
    setValueState(v);
    onValueChange?.(v);
  };
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            onClick={() => setValue(clearable && value === o.value ? "" : o.value)}
            className={chip(value === o.value, tone)}
          >
            <ChipContent o={o} active={value === o.value} />
          </button>
        ))}
      </div>
      <input type="hidden" name={name} value={value} />
    </fieldset>
  );
}

/** Multi-choice pills: real checkboxes, so the form posts repeated values. */
function ToggleChips({ name, label, options, defaultValue = [], tone = "neutral" }: { name: string; label: string; options: Option[]; defaultValue?: string[]; tone?: Tone }) {
  const [on, setOn] = useState<string[]>(defaultValue);
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o.value} className="cursor-pointer">
            <input
              type="checkbox"
              name={name}
              value={o.value}
              checked={on.includes(o.value)}
              onChange={(e) => setOn((xs) => (e.target.checked ? [...xs, o.value] : xs.filter((x) => x !== o.value)))}
              className="peer sr-only"
            />
            <span className={cn(chip(on.includes(o.value), tone), "peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50")}>
              <ChipContent o={o} active={on.includes(o.value)} />
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function ChipList({ id, name, label, hint, error, placeholder, defaultValue, suggestions, tone }: { id: string; name: string; label: string; hint?: string; error?: string | string[]; placeholder: string; defaultValue?: string; suggestions?: string[]; tone?: Tone }) {
  const [items, setItems] = useState(() => splitList(defaultValue));
  return (
    <FormField id={id} label={label} hint={hint} error={error}>
      <TagInput id={id} value={items} onChange={setItems} placeholder={placeholder} suggestions={suggestions} max={60} tone={tone} describedBy={hint ? `${id}-hint` : undefined} />
      <input type="hidden" name={name} value={items.join(", ")} />
    </FormField>
  );
}

function YearsStepper({ defaultValue, error, label, t }: { defaultValue?: string; error?: string | string[]; label: string; t: (k: "form.decrease" | "form.increase" | "form.years") => string }) {
  const [v, setV] = useState(defaultValue ?? "");
  const n = Number(v) || 0;
  const step = (d: number) => setV(String(Math.min(70, Math.max(0, n + d))));
  return (
    <FormField id="yearsExperience" label={label} error={error}>
      <div className="flex h-10 w-fit items-center rounded-xl border border-input bg-background">
        <Button type="button" variant="ghost" size="icon" className="size-10 rounded-l-xl rounded-r-none" onClick={() => step(-1)} aria-label={t("form.decrease")}>
          <Minus className="size-4" aria-hidden />
        </Button>
        <input
          id="yearsExperience"
          name="yearsExperience"
          inputMode="numeric"
          value={v}
          onChange={(e) => setV(e.target.value.replace(/[^\d.]/g, "").slice(0, 4))}
          placeholder="–"
          className="w-12 bg-transparent text-center text-sm tabular-nums outline-none"
        />
        <span className="pr-1 text-xs text-muted-foreground">{t("form.years")}</span>
        <Button type="button" variant="ghost" size="icon" className="size-10 rounded-l-none rounded-r-xl" onClick={() => step(1)} aria-label={t("form.increase")}>
          <Plus className="size-4" aria-hidden />
        </Button>
      </div>
    </FormField>
  );
}


/**
 * One collapsible group of the form. Closed groups stay mounted (a closed <details> still posts its
 * inputs), so nothing typed or imported is lost.
 */
function Section({
  icon: Icon,
  tone,
  title,
  summary,
  open,
  onToggle,
  children,
}: {
  icon: LucideIcon;
  tone: Tone;
  title: string;
  summary: string;
  open: boolean;
  onToggle?: (open: boolean) => void;
  children: ReactNode;
}) {
  return (
    <details open={open} onToggle={onToggle ? (e) => onToggle(e.currentTarget.open) : undefined} className="group/sec rounded-3xl border border-card-border bg-card shadow-card">
      <summary className="flex cursor-pointer list-none items-center gap-3 rounded-3xl p-5 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", TONE[tone].badge)}>
          <Icon className="size-[18px]" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-base font-semibold">{title}</span>
          <span className="block text-sm text-muted-foreground">{summary}</span>
        </span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open/sec:rotate-180" aria-hidden />
      </summary>
      <div className="grid gap-6 px-5 pt-1 pb-6 sm:px-6">{children}</div>
    </details>
  );
}

function ToggleRow({ name, defaultChecked, children }: { name: string; defaultChecked?: boolean; children: ReactNode }) {
  const [on, setOn] = useState(Boolean(defaultChecked));
  return (
    <Label
      className={cn(
        "flex cursor-pointer items-center gap-3 rounded-2xl border p-3.5 font-normal transition-colors",
        on ? "border-success/40 bg-success-soft" : "border-border hover:border-foreground/30",
      )}
    >
      <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg transition-colors", on ? "bg-success text-background" : "bg-muted text-muted-foreground")}>
        <ShieldCheck className="size-4" aria-hidden />
      </span>
      <span className="flex-1 text-sm">{children}</span>
      <Checkbox name={name} checked={on} onCheckedChange={(v) => setOn(v === true)} />
    </Label>
  );
}

type FieldKey = keyof CandidateDefaults;
const GROUPS = {
  contact: ["headline", "email", "phone", "linkedinUrl", "postalCode"],
  matching: ["skills", "seniority", "yearsExperience", "languages", "workArrangements", "locationCity", "locationRegion", "locationCountry"],
  details: ["salaryMin", "salaryMax", "availableFrom", "summary"],
  mobility: ["travelAvailability", "relocationScope", "relocationDestinations", "hasPassport", "passportCountries", "workAuthorization"],
  notes: ["sourceDetail", "notes", "privacyNoticeGiven"],
} satisfies Record<string, FieldKey[]>;
/** Errors that belong to a group but aren't named after one of its defaults. */
const EXTRA_ERRORS: Partial<Record<keyof typeof GROUPS, string[]>> = { details: ["salaryCurrency"] };
const CONSENT_FIELDS = ["consentLegalBasis", "consentScope", "consentEvidence", "consentExpiresAt"];

const filled = (v: unknown) => (Array.isArray(v) ? v.length > 0 : Boolean(typeof v === "string" ? v.trim() : v));

/**
 * New candidate (`variant="new"`): only the name shows until a resume is imported or the recruiter
 * chooses to fill in manually. Then each group opens when it holds data; the rest stay folded.
 * Edit: groups with data open, empty ones folded.
 */
export function CandidateForm({
  action,
  defaults = {},
  cancelHref,
  submitLabel,
  variant = "edit",
  imported = false,
  countryDefault,
}: {
  action: (state: ActionResult | null, formData: FormData) => Promise<ActionResult>;
  defaults?: CandidateDefaults;
  cancelHref: string;
  submitLabel: string;
  variant?: "new" | "edit";
  /** The defaults came from a resume import. */
  imported?: boolean;
  /** Country pre-selected when the candidate has none (the organization's). */
  countryDefault?: string;
}) {
  const [state, formAction] = useActionState(action, null);
  const fe = state && !state.ok ? state.fieldErrors : undefined;
  const d = defaults;
  const t = useT("candidates");
  const tg = useGlobalT();
  const isNew = variant === "new";

  const [manual, setManual] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [name, setName] = useState(d.fullName ?? "");
  const [relocation, setRelocation] = useState(d.relocationScope ?? "");
  const [passport, setPassport] = useState(d.hasPassport ?? "");
  // Follow-up questions only appear when they apply; existing data keeps them visible on edit.
  const showDestinations = relocation === "international" || (!relocation && Boolean(d.relocationDestinations));
  const showPassportCountries = passport === "yes" || (!passport && Boolean(d.passportCountries));

  const errorKeys = Object.keys(fe ?? {}).filter((k) => fe?.[k]?.length);
  const expanded = !isNew || imported || manual || errorKeys.some((k) => k !== "fullName");
  const groupOpen = (g: keyof typeof GROUPS) =>
    (GROUPS[g] as FieldKey[]).some((k) => filled(d[k])) ||
    errorKeys.some((k) => (GROUPS[g] as string[]).includes(k) || EXTRA_ERRORS[g]?.includes(k)) ||
    // Filling in by hand: open the two groups that make matching work.
    (manual && !imported && (g === "contact" || g === "matching"));
  const consentErrors = errorKeys.some((k) => CONSENT_FIELDS.includes(k));

  return (
    <ActionForm action={formAction} className="grid gap-4" noValidate>
      <Panel className="grid gap-4 p-5 sm:p-6">
        <div className="flex items-center gap-4">
          <span
            className={cn(
              "grid size-14 shrink-0 place-items-center rounded-2xl text-lg font-semibold transition-colors sm:size-16 sm:text-xl",
              name.trim() ? "bg-tile-yellow text-tile-foreground" : "bg-muted text-muted-foreground",
            )}
            aria-hidden
          >
            {name.trim() ? initials(name) : <UserRound className="size-7" />}
          </span>
          <div className="grid flex-1 gap-2">
            <FormField id="fullName" label={t("form.fullName")} error={fe?.fullName} required>
              <Input id="fullName" name="fullName" value={name} onChange={(e) => setName(e.target.value)} required autoComplete="off" className="h-11 text-base font-medium" />
            </FormField>
          </div>
        </div>
        {!expanded ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border/60 pt-4">
            <Button type="button" variant="outline" onClick={() => setManual(true)} aria-expanded={false} aria-controls="candidate-details">
              <PencilLine className="size-4" aria-hidden /> {t("form.manual")}
            </Button>
            <span className="text-sm text-muted-foreground">{t("form.manualHint")}</span>
          </div>
        ) : null}
      </Panel>

      <div id="candidate-details" hidden={!expanded} className="grid gap-4">
        <Section icon={Contact} tone="orange" title={t("form.contactTitle")} summary={t("form.contactSummary")} open={groupOpen("contact")}>
          <FormField id="headline" label={t("form.headline")} error={fe?.headline}>
            <Input id="headline" name="headline" defaultValue={d.headline} placeholder={t("form.headlineHint")} />
          </FormField>
          <div className="grid gap-3 sm:grid-cols-2">
            <IconInput icon={Mail} id="email" name="email" type="email" label={t("form.email")} defaultValue={d.email} autoComplete="off" error={fe?.email} />
            <IconInput icon={Phone} id="phone" name="phone" type="tel" label={t("form.phone")} defaultValue={d.phone} autoComplete="off" error={fe?.phone} />
            <IconInput icon={Link2} id="linkedinUrl" name="linkedinUrl" type="url" inputMode="url" label={t("form.linkedin")} placeholder={`${t("form.linkedin")} · linkedin.com/in/…`} defaultValue={d.linkedinUrl} autoComplete="off" error={fe?.linkedinUrl} />
            <IconInput icon={MapPin} id="postalCode" name="postalCode" label={t("form.postalCode")} hint={t("form.postalCodeHint")} defaultValue={d.postalCode} autoComplete="off" error={fe?.postalCode} />
          </div>
        </Section>

        <Section icon={Sparkles} tone="blue" title={t("form.matchingTitle")} summary={t("form.matchingSummary")} open={groupOpen("matching")}>
          <ChipList id="skills" name="skills" label={t("form.skills")} error={fe?.skills} placeholder={t("form.skillsPlaceholder")} defaultValue={d.skills} tone="blue" />

          <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_auto]">
            <ChoiceChips
              name="seniority"
              label={t("form.seniority")}
              clearable
              tone="violet"
              defaultValue={d.seniority}
              options={(Object.keys(SENIORITY) as (keyof typeof SENIORITY)[]).map((v) => ({ value: v, label: tg(`labels.seniority.${v}`) }))}
            />
            <YearsStepper defaultValue={d.yearsExperience} error={fe?.yearsExperience} label={t("form.yearsExperience")} t={t} />
          </div>
          {fe?.seniority ? <p role="alert" className="-mt-4 text-xs font-medium text-danger">{fe.seniority}</p> : null}

          <ChipList id="languages" name="languages" label={t("form.languages")} error={fe?.languages} placeholder={t("form.languagesPlaceholder")} defaultValue={d.languages} suggestions={LANGUAGE_SUGGESTIONS} tone="green" />

          <ToggleChips
            name="workArrangements"
            label={t("form.arrangements")}
            tone="orange"
            defaultValue={d.workArrangements}
            options={(Object.keys(ARRANGEMENT) as (keyof typeof ARRANGEMENT)[]).map((v) => ({ value: v, label: tg(`labels.arrangement.${v}`), icon: ARRANGEMENT_ICON[v] }))}
          />

          <LocationFields
            defaults={{ country: d.locationCountry ?? countryDefault ?? "", region: d.locationRegion, city: d.locationCity }}
            labels={{ country: t("form.country"), region: t("form.region"), city: t("form.city") }}
            errors={{ country: fe?.locationCountry, region: fe?.locationRegion, city: fe?.locationCity }}
          />
        </Section>

        <Section icon={Wallet} tone="neutral" title={t("form.moreDetails")} summary={t("form.moreDetailsHint")} open={groupOpen("details")}>
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
            <fieldset className="grid gap-1.5">
              <legend className="mb-1.5 text-sm font-medium">{t("form.salaryRange")}</legend>
              <div className="flex items-center gap-2">
                <NativeSelect id="salaryCurrency" name="salaryCurrency" defaultValue={d.salaryCurrency ?? "CAD"} aria-label={t("form.currency")} className="w-24 shrink-0">
                  {CURRENCIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </NativeSelect>
                <Input id="salaryMin" name="salaryMin" inputMode="decimal" defaultValue={d.salaryMin} placeholder={t("form.salaryFrom")} aria-label={t("form.salaryMin")} />
                <span className="text-muted-foreground" aria-hidden>–</span>
                <Input id="salaryMax" name="salaryMax" inputMode="decimal" defaultValue={d.salaryMax} placeholder={t("form.salaryTo")} aria-label={t("form.salaryMax")} />
              </div>
              {[fe?.salaryMin, fe?.salaryMax, fe?.salaryCurrency].flat().filter(Boolean)[0] ? (
                <p role="alert" className="text-xs font-medium text-danger">
                  {[fe?.salaryMin, fe?.salaryMax, fe?.salaryCurrency].flat().filter(Boolean)[0]}
                </p>
              ) : null}
            </fieldset>
            <FormField id="availableFrom" label={t("form.availableFrom")} error={fe?.availableFrom}>
              <Input id="availableFrom" name="availableFrom" type="date" defaultValue={d.availableFrom} />
            </FormField>
          </div>
          <FormField id="summary" label={t("form.summary")} error={fe?.summary}>
            <Textarea id="summary" name="summary" rows={4} defaultValue={d.summary} />
          </FormField>
        </Section>

        <Section icon={Globe} tone="green" title={t("form.mobilityTitle")} summary={t("form.mobilityBody")} open={groupOpen("mobility")}>
          <ChoiceChips
            name="travelAvailability"
            label={t("form.travel")}
            clearable
            tone="blue"
            defaultValue={d.travelAvailability}
            options={TRAVEL.map((v) => ({ value: v, label: t(`mobility.travel.${v}`), icon: TRAVEL_ICON[v] }))}
          />
          <div className="grid gap-4">
            <ChoiceChips
              name="relocationScope"
              label={t("form.relocation")}
              clearable
              tone="green"
              defaultValue={d.relocationScope}
              onValueChange={setRelocation}
              options={RELOCATION.map((v) => ({ value: v, label: t(`mobility.relocation.${v}`), icon: RELOCATION_ICON[v] }))}
            />
            {showDestinations ? (
              <div className="border-l-2 border-success/30 pl-4">
                <CountryMultiSelect id="relocationDestinations" name="relocationDestinations" label={t("form.destinations")} hint={t("form.destinationsHint")} error={fe?.relocationDestinations} defaultValue={splitList(d.relocationDestinations)} tone="green" />
              </div>
            ) : null}
          </div>
          <div className="grid gap-4 border-t border-border/60 pt-6">
            <ChoiceChips
              name="hasPassport"
              label={t("form.passport")}
              clearable
              tone="violet"
              defaultValue={d.hasPassport}
              onValueChange={setPassport}
              options={[
                { value: "yes", label: t("mobility.passport.yes"), icon: BadgeCheck },
                { value: "no", label: t("mobility.passport.no"), icon: CircleSlash },
              ]}
            />
            {showPassportCountries ? (
              <div className="border-l-2 border-violet/30 pl-4">
                <CountryMultiSelect id="passportCountries" name="passportCountries" label={t("form.passportCountries")} hint={t("form.passportCountriesHint")} error={fe?.passportCountries} defaultValue={splitList(d.passportCountries)} max={10} tone="violet" />
              </div>
            ) : null}
          </div>
          <CountryMultiSelect id="workAuthorization" name="workAuthorization" label={t("form.workAuthorization")} hint={t("form.workAuthorizationHint")} error={fe?.workAuthorization} defaultValue={splitList(d.workAuthorization)} tone="blue" />
        </Section>

        <Section icon={NotebookPen} tone="violet" title={t("form.notesTitle")} summary={t("form.notesSummary")} open={groupOpen("notes")}>
          <FormField id="notes" label={t("form.notes")} hint={t("form.notesHint")} error={fe?.notes}>
            <Textarea id="notes" name="notes" rows={3} defaultValue={d.notes} />
          </FormField>
          <FormField id="sourceDetail" label={t("form.sourceDetail")} error={fe?.sourceDetail}>
            <Input id="sourceDetail" name="sourceDetail" defaultValue={d.sourceDetail} placeholder={t("form.sourceDetailHint")} />
          </FormField>
          <ToggleRow name="privacyNoticeGiven" defaultChecked={d.privacyNoticeGiven}>
            {t("form.privacyNotice")}
          </ToggleRow>
        </Section>

        {isNew ? (
          <Section icon={ShieldCheck} tone="green" title={t("form.authTitle")} summary={t("form.authSummary")} open={authOpen || consentErrors} onToggle={setAuthOpen}>
            <FormField id="consentEvidence" label={t("consent.evidenceLabel")} error={fe?.consentEvidence} hint={t("consent.evidenceHint")}>
              <Textarea id="consentEvidence" name="consentEvidence" rows={2} />
            </FormField>
            <FormField id="consentScope" label={t("consent.scope")} error={fe?.consentScope}>
              <Input id="consentScope" name="consentScope" defaultValue={t("consent.scopeDefault")} />
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="consentLegalBasis" label={t("consent.basisLabel")} error={fe?.consentLegalBasis}>
                <NativeSelect id="consentLegalBasis" name="consentLegalBasis" defaultValue="consent">
                  {(Object.keys(LEGAL_BASIS) as (keyof typeof LEGAL_BASIS)[]).map((v) => (
                    <option key={v} value={v}>
                      {tg(`labels.legalBasis.${v}`)}
                    </option>
                  ))}
                </NativeSelect>
              </FormField>
              <FormField id="consentExpiresAt" label={t("consent.expiresAt")} error={fe?.consentExpiresAt}>
                <Input id="consentExpiresAt" name="consentExpiresAt" type="date" />
              </FormField>
            </div>
            <p className="text-sm text-muted-foreground">{t("form.authHint")}</p>
          </Section>
        ) : null}
      </div>

      {/* Where the candidate came from is known: a resume import says so, everything else here is manual. */}
      {isNew ? <input type="hidden" name="source" value={d.source ?? "manual"} /> : null}
      <input type="hidden" name="tags" value={d.tags ?? ""} />

      <FormMessage state={state} />
      {/* Plain save comes first in the DOM so Enter in a field never turns matching on; row-reverse puts it on the right. */}
      <div className="flex flex-col gap-2 sm:flex-row-reverse sm:justify-start">
        <SubmitButton name="intent" value="save">{submitLabel}</SubmitButton>
        {isNew && expanded ? (
          <SubmitButton variant="secondary" name="intent" value="activate" onClick={() => setAuthOpen(true)}>
            <ShieldCheck className="size-4" aria-hidden /> {t("form.saveAndMatch")}
          </SubmitButton>
        ) : null}
        <Button variant="outline" asChild>
          <Link href={cancelHref}>{t("form.cancel")}</Link>
        </Button>
      </div>
    </ActionForm>
  );
}
