"use client";

import { useState, type ReactNode } from "react";
import {
  BadgeCheck, Building2, Check, CircleSlash, Globe, House, Laptop, Link2, Mail, Map, MapPin, Minus, Plane, PlaneTakeoff, Plus, ShieldCheck, Shuffle, Trash2, type LucideIcon,
} from "lucide-react";
import { SUPPORTED_CURRENCIES } from "@/lib/money/currency";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/shared/form-field";
import { LocationFields } from "@/components/shared/location-fields";
import { PhoneInput } from "@/components/shared/phone-input";
import { CountryMultiSelect } from "@/components/shared/country-multi-select";
import { TagInput } from "@/features/organizations/components/tag-input";
import { ARRANGEMENT, SENIORITY } from "@/lib/labels";
import { NativeSelect } from "@/components/shared/native-select";
import { cn } from "@/lib/utils";
import { CHOICE } from "@/components/shared/tones";
import { useGlobalT, useT } from "@/i18n/client";
import { MAX_EXPERIENCES, type ExperienceDraft } from "../schemas";

const CURRENCIES = SUPPORTED_CURRENCIES;
const LANGUAGE_SUGGESTIONS = ["english", "french", "portuguese", "spanish"];
export const TRAVEL = ["none", "occasional", "frequent"] as const;
export const RELOCATION = ["none", "region", "country", "international"] as const;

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
  experiences: ExperienceDraft[];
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

export const splitList = (s?: string) =>
  (s ?? "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);

const CHIP_BASE =
  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";
const chip = (active: boolean) => cn(CHIP_BASE, active ? CHOICE.selected : CHOICE.idle);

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

export function initials(name: string) {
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
  onValueChange,
}: {
  name: string;
  label: string;
  options: Option[];
  defaultValue?: string;
  clearable?: boolean;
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
            className={chip(value === o.value)}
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
function ToggleChips({ name, label, options, defaultValue = [] }: { name: string; label: string; options: Option[]; defaultValue?: string[] }) {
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
            <span className={cn(chip(on.includes(o.value)), "peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50")}>
              <ChipContent o={o} active={on.includes(o.value)} />
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function ChipList({ id, name, label, hint, error, placeholder, defaultValue, suggestions }: { id: string; name: string; label: string; hint?: string; error?: string | string[]; placeholder: string; defaultValue?: string; suggestions?: string[] }) {
  const [items, setItems] = useState(() => splitList(defaultValue));
  return (
    <FormField id={id} label={label} hint={hint} error={error}>
      <TagInput id={id} value={items} onChange={setItems} placeholder={placeholder} suggestions={suggestions} max={60} describedBy={hint ? `${id}-hint` : undefined} />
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

const EMPTY_ROLE: ExperienceDraft = { title: "", company: "", startDate: "", endDate: "", description: "" };
const roleFilled = (e: ExperienceDraft) => Object.values(e).some((v) => v.trim());

/** Work history: editable rows, posted as JSON in one hidden field. Empty rows are dropped. */
export function ExperienceList({ defaultValue, error, t }: { defaultValue?: ExperienceDraft[]; error?: string | string[]; t: ReturnType<typeof useT<"candidates">> }) {
  const [rows, setRows] = useState(() => (defaultValue ?? []).map((e, i) => ({ ...e, key: i })));
  const [nextKey, setNextKey] = useState(rows.length);
  const update = (key: number, patch: Partial<ExperienceDraft>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const add = () => {
    setRows((rs) => [...rs, { ...EMPTY_ROLE, key: nextKey }]);
    setNextKey((k) => k + 1);
  };
  const posted = rows.map((r) => ({ title: r.title, company: r.company, startDate: r.startDate, endDate: r.endDate, description: r.description })).filter(roleFilled);
  const msg = Array.isArray(error) ? error[0] : error;
  return (
    <div className="grid gap-3">
      {rows.length === 0 ? <p className="text-sm text-muted-foreground">{t("form.experienceEmpty")}</p> : null}
      <ol className="grid gap-3">
        {rows.map((r, i) => (
          <li key={r.key} className="grid gap-3 rounded-2xl border border-border p-4">
            <div className="flex items-start gap-2">
              <div className="grid flex-1 gap-3 sm:grid-cols-2">
                <Input value={r.title} onChange={(e) => update(r.key, { title: e.target.value })} aria-label={t("form.experienceRole")} placeholder={t("form.experienceRole")} maxLength={200} />
                <Input value={r.company} onChange={(e) => update(r.key, { company: e.target.value })} aria-label={t("form.experienceCompany")} placeholder={t("form.experienceCompany")} maxLength={200} />
              </div>
              <Button type="button" variant="ghost" size="icon" onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))} aria-label={t("form.experienceRemove", { n: i + 1 })}>
                <Trash2 className="size-4" aria-hidden />
              </Button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Label className="grid gap-1 text-xs font-normal text-muted-foreground">
                {t("form.experienceStart")}
                <Input type="month" value={r.startDate} onChange={(e) => update(r.key, { startDate: e.target.value })} placeholder="YYYY-MM" />
              </Label>
              <Label className="grid gap-1 text-xs font-normal text-muted-foreground">
                {t("form.experienceEnd")}
                <Input type="month" value={r.endDate} onChange={(e) => update(r.key, { endDate: e.target.value })} placeholder="YYYY-MM" />
              </Label>
            </div>
            <Textarea value={r.description} onChange={(e) => update(r.key, { description: e.target.value })} aria-label={t("form.experienceDescription")} placeholder={t("form.experienceDescription")} rows={2} maxLength={4000} />
          </li>
        ))}
      </ol>
      {rows.length < MAX_EXPERIENCES ? (
        <Button type="button" variant="outline" className="w-fit" onClick={add}>
          <Plus className="size-4" aria-hidden /> {t("form.experienceAdd")}
        </Button>
      ) : null}
      {msg ? <p role="alert" className="text-xs font-medium text-danger">{msg}</p> : null}
      <input type="hidden" name="experiences" value={JSON.stringify(posted)} />
    </div>
  );
}

function ToggleRow({ name, defaultChecked, children }: { name: string; defaultChecked?: boolean; children: ReactNode }) {
  const [on, setOn] = useState(Boolean(defaultChecked));
  return (
    <Label
      className={cn(
        "flex cursor-pointer items-center gap-3 rounded-2xl border p-3.5 font-normal transition-colors",
        on ? "border-foreground/30 bg-muted/60" : "border-border hover:border-foreground/30",
      )}
    >
      <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg transition-colors", on ? "bg-foreground text-background" : "bg-muted text-muted-foreground")}>
        <ShieldCheck className="size-4" aria-hidden />
      </span>
      <span className="flex-1 text-sm">{children}</span>
      <Checkbox name={name} checked={on} onCheckedChange={(v) => setOn(v === true)} />
    </Label>
  );
}

export type FieldErrors = Record<string, string[] | undefined> | undefined;
type GroupProps = { d: CandidateDefaults; fe: FieldErrors };

/** Headline, email, phone, LinkedIn, postal code. */
export function ContactFields({ d, fe, countryDefault }: GroupProps & { countryDefault?: string }) {
  const t = useT("candidates");
  return (
    <>
      <FormField id="headline" label={t("form.headline")} error={fe?.headline}>
        <Input id="headline" name="headline" defaultValue={d.headline} placeholder={t("form.headlineHint")} />
      </FormField>
      <div className="grid gap-3 sm:grid-cols-2">
        <IconInput icon={Mail} id="email" name="email" type="email" label={t("form.email")} defaultValue={d.email} autoComplete="off" error={fe?.email} />
        <PhoneInput id="phone" name="phone" label={t("form.phone")} countryLabel={t("form.phoneCountry")} defaultValue={d.phone} defaultCountry={d.locationCountry || countryDefault} error={fe?.phone} />
        <IconInput icon={Link2} id="linkedinUrl" name="linkedinUrl" type="url" inputMode="url" label={t("form.linkedin")} placeholder={`${t("form.linkedin")} · linkedin.com/in/…`} defaultValue={d.linkedinUrl} autoComplete="off" error={fe?.linkedinUrl} />
        <IconInput icon={MapPin} id="postalCode" name="postalCode" label={t("form.postalCode")} hint={t("form.postalCodeHint")} defaultValue={d.postalCode} autoComplete="off" error={fe?.postalCode} />
      </div>
    </>
  );
}

/** Country, province/state, city. */
export function LocationGroup({ d, fe, countryDefault }: GroupProps & { countryDefault?: string }) {
  const t = useT("candidates");
  return (
    <LocationFields
      defaults={{ country: d.locationCountry || countryDefault || "", region: d.locationRegion, city: d.locationCity }}
      labels={{ country: t("form.country"), region: t("form.region"), city: t("form.city") }}
      errors={{ country: fe?.locationCountry, region: fe?.locationRegion, city: fe?.locationCity }}
    />
  );
}

/** Skills, seniority, years, languages, work arrangements. */
export function MatchingFields({ d, fe }: GroupProps) {
  const t = useT("candidates");
  const tg = useGlobalT();
  return (
    <>
      <ChipList id="skills" name="skills" label={t("form.skills")} error={fe?.skills} placeholder={t("form.skillsPlaceholder")} defaultValue={d.skills} />
      <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_auto]">
        <ChoiceChips
          name="seniority"
          label={t("form.seniority")}
          clearable
          defaultValue={d.seniority}
          options={(Object.keys(SENIORITY) as (keyof typeof SENIORITY)[]).map((v) => ({ value: v, label: tg(`labels.seniority.${v}`) }))}
        />
        <YearsStepper defaultValue={d.yearsExperience} error={fe?.yearsExperience} label={t("form.yearsExperience")} t={t} />
      </div>
      {fe?.seniority ? <p role="alert" className="-mt-3 text-xs font-medium text-danger">{fe.seniority}</p> : null}
      <ChipList id="languages" name="languages" label={t("form.languages")} error={fe?.languages} placeholder={t("form.languagesPlaceholder")} defaultValue={d.languages} suggestions={LANGUAGE_SUGGESTIONS} />
      <ToggleChips
        name="workArrangements"
        label={t("form.arrangements")}
        defaultValue={d.workArrangements}
        options={(Object.keys(ARRANGEMENT) as (keyof typeof ARRANGEMENT)[]).map((v) => ({ value: v, label: tg(`labels.arrangement.${v}`), icon: ARRANGEMENT_ICON[v] }))}
      />
    </>
  );
}

/** Salary range and availability date. */
export function PayFields({ d, fe }: GroupProps) {
  const t = useT("candidates");
  const err = [fe?.salaryMin, fe?.salaryMax, fe?.salaryCurrency].flat().filter(Boolean)[0];
  return (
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
        {err ? <p role="alert" className="text-xs font-medium text-danger">{err}</p> : null}
      </fieldset>
      <FormField id="availableFrom" label={t("form.availableFrom")} error={fe?.availableFrom}>
        <Input id="availableFrom" name="availableFrom" type="date" defaultValue={d.availableFrom} />
      </FormField>
    </div>
  );
}

export function SummaryField({ d, fe, rows = 4 }: GroupProps & { rows?: number }) {
  const t = useT("candidates");
  return (
    <FormField id="summary" label={t("form.summary")} error={fe?.summary}>
      <Textarea id="summary" name="summary" rows={rows} defaultValue={d.summary} />
    </FormField>
  );
}

/** Travel, relocation (+ destinations), passport (+ countries), work authorization. */
export function MobilityFields({ d, fe }: GroupProps) {
  const t = useT("candidates");
  const [relocation, setRelocation] = useState(d.relocationScope ?? "");
  const [passport, setPassport] = useState(d.hasPassport ?? "");
  // Follow-up questions only appear when they apply; existing data keeps them visible on edit.
  const showDestinations = relocation === "international" || (!relocation && Boolean(d.relocationDestinations));
  const showPassportCountries = passport === "yes" || (!passport && Boolean(d.passportCountries));
  return (
    <>
      <ChoiceChips
        name="travelAvailability"
        label={t("form.travel")}
        clearable
        defaultValue={d.travelAvailability}
        options={TRAVEL.map((v) => ({ value: v, label: t(`mobility.travel.${v}`), icon: TRAVEL_ICON[v] }))}
      />
      <div className="grid gap-4">
        <ChoiceChips
          name="relocationScope"
          label={t("form.relocation")}
          clearable
          defaultValue={d.relocationScope}
          onValueChange={setRelocation}
          options={RELOCATION.map((v) => ({ value: v, label: t(`mobility.relocation.${v}`), icon: RELOCATION_ICON[v] }))}
        />
        {showDestinations ? (
          <div className="border-l-2 border-border pl-4">
            <CountryMultiSelect id="relocationDestinations" name="relocationDestinations" label={t("form.destinations")} hint={t("form.destinationsHint")} error={fe?.relocationDestinations} defaultValue={splitList(d.relocationDestinations)} />
          </div>
        ) : null}
      </div>
      <div className="grid gap-4">
        <ChoiceChips
          name="hasPassport"
          label={t("form.passport")}
          clearable
          defaultValue={d.hasPassport}
          onValueChange={setPassport}
          options={[
            { value: "yes", label: t("mobility.passport.yes"), icon: BadgeCheck },
            { value: "no", label: t("mobility.passport.no"), icon: CircleSlash },
          ]}
        />
        {showPassportCountries ? (
          <div className="border-l-2 border-border pl-4">
            <CountryMultiSelect id="passportCountries" name="passportCountries" label={t("form.passportCountries")} hint={t("form.passportCountriesHint")} error={fe?.passportCountries} defaultValue={splitList(d.passportCountries)} max={10} />
          </div>
        ) : null}
      </div>
      <CountryMultiSelect id="workAuthorization" name="workAuthorization" label={t("form.workAuthorization")} hint={t("form.workAuthorizationHint")} error={fe?.workAuthorization} defaultValue={splitList(d.workAuthorization)} />
    </>
  );
}

/** Private notes, where the candidate came from, privacy notice. */
export function NotesFields({ d, fe }: GroupProps) {
  const t = useT("candidates");
  return (
    <>
      <FormField id="notes" label={t("form.notes")} hint={t("form.notesHint")} error={fe?.notes}>
        <Textarea id="notes" name="notes" rows={3} defaultValue={d.notes} />
      </FormField>
      <FormField id="sourceDetail" label={t("form.sourceDetail")} error={fe?.sourceDetail}>
        <Input id="sourceDetail" name="sourceDetail" defaultValue={d.sourceDetail} placeholder={t("form.sourceDetailHint")} />
      </FormField>
      <ToggleRow name="privacyNoticeGiven" defaultChecked={d.privacyNoticeGiven}>
        {t("form.privacyNotice")}
      </ToggleRow>
    </>
  );
}

export function ExperienceFields({ d, fe }: GroupProps) {
  const t = useT("candidates");
  return <ExperienceList defaultValue={d.experiences} error={fe?.experiences} t={t} />;
}
