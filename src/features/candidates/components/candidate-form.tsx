"use client";

import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { BriefcaseBusiness, ChevronDown, Contact, Globe, NotebookPen, PencilLine, ShieldCheck, Sparkles, UserRound, Wallet, type LucideIcon } from "lucide-react";
import { ActionForm } from "@/components/shared/action-form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ConfirmCheckbox } from "@/components/shared/confirm-checkbox";
import { FormField } from "@/components/shared/form-field";
import { SubmitButton } from "@/components/shared/submit-button";
import { FormMessage } from "@/components/shared/form-message";
import { Panel } from "@/components/shared/card";
import type { ActionResult } from "@/lib/actions/result";
import { ARRANGEMENT, SENIORITY } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { useGlobalT, useT } from "@/i18n/client";
import {
  ContactFields, ExperienceFields, LocationGroup, MatchingFields, MobilityFields, NotesFields, PayFields, SummaryField,
  RELOCATION, TRAVEL, initials, splitList, type CandidateDefaults,
} from "./candidate-fields";

export type { CandidateDefaults } from "./candidate-fields";

/**
 * One collapsible group of the form. Closed groups stay mounted (a closed <details> still posts its
 * inputs), so nothing typed or imported is lost.
 */
/** Values posted by the inputs inside `el`, by name (checkboxes only when checked). */
function readFields(el: HTMLElement) {
  const out: Record<string, string[]> = {};
  el.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>("input[name], textarea[name], select[name]").forEach((f) => {
    if (f.name.endsWith("__pick") || f.disabled) return;
    if (f instanceof HTMLInputElement && (f.type === "checkbox" || f.type === "radio") && !f.checked) return;
    const v = f.value.trim();
    if (v) (out[f.name] ??= []).push(v);
  });
  return out;
}
type Fields = ReturnType<typeof readFields>;

function Section({
  icon: Icon,
  title,
  summary,
  describe,
  open,
  children,
}: {
  icon: LucideIcon;
  title: string;
  summary: string;
  /** What the group holds, shown in place of `summary` while it is folded. */
  describe?: (f: Fields) => (string | number | null | undefined | false)[];
  open: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  const [isOpen, setIsOpen] = useState(open);
  const [filled, setFilled] = useState("");
  const refresh = () => {
    if (ref.current && describe) setFilled(describe(readFields(ref.current)).filter(Boolean).join(" · "));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(refresh, []);
  return (
    <details
      ref={ref}
      open={open}
      onToggle={(e) => {
        const now = e.currentTarget.open;
        setIsOpen(now);
        if (!now) refresh();
      }}
      className="group/sec"
    >
      <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-4 transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring/50 sm:px-6 [&::-webkit-details-marker]:hidden">
        <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">{title}</span>
          {!isOpen && filled ? (
            <span className="block truncate text-sm text-foreground/80">{filled}</span>
          ) : (
            <span className="block truncate text-sm text-muted-foreground">{summary}</span>
          )}
        </span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open/sec:rotate-180" aria-hidden />
      </summary>
      <div className="grid gap-5 px-5 pt-1 pb-6 sm:px-6">{children}</div>
    </details>
  );
}

type FieldKey = keyof CandidateDefaults;
const GROUPS = {
  contact: ["headline", "email", "phone", "linkedinUrl", "postalCode"],
  matching: ["skills", "seniority", "yearsExperience", "languages", "workArrangements", "locationCity", "locationRegion", "locationCountry"],
  experience: ["experiences"],
  details: ["salaryMin", "salaryMax", "availableFrom", "summary"],
  mobility: ["travelAvailability", "relocationScope", "relocationDestinations", "hasPassport", "passportCountries", "workAuthorization"],
  notes: ["sourceDetail", "notes", "privacyNoticeGiven"],
} satisfies Record<string, FieldKey[]>;
/** Errors that belong to a group but aren't named after one of its defaults. */
const EXTRA_ERRORS: Partial<Record<keyof typeof GROUPS, string[]>> = { details: ["salaryCurrency"] };

const first = (f: Fields, k: string) => f[k]?.[0];
const listCount = (f: Fields, k: string) => splitList(first(f, k)).length;
const roleCount = (f: Fields) => {
  try {
    return (JSON.parse(first(f, "experiences") ?? "[]") as unknown[]).length;
  } catch {
    return 0;
  }
};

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
  const [name, setName] = useState(d.fullName ?? "");

  const errorKeys = Object.keys(fe ?? {}).filter((k) => fe?.[k]?.length);
  const expanded = !isNew || imported || manual || errorKeys.some((k) => k !== "fullName" && k !== "authorizationConfirmed");
  const groupOpen = (g: keyof typeof GROUPS) =>
    (GROUPS[g] as FieldKey[]).some((k) => filled(d[k])) ||
    errorKeys.some((k) => (GROUPS[g] as string[]).includes(k) || EXTRA_ERRORS[g]?.includes(k)) ||
    // Filling in by hand: open the two groups that make matching work.
    (manual && !imported && (g === "contact" || g === "matching"));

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

      <div id="candidate-details" hidden={!expanded} className="divide-y divide-border/70 overflow-hidden rounded-3xl border border-card-border bg-card shadow-card">
        <Section icon={Contact} title={t("form.contactTitle")} summary={t("form.contactSummary")} describe={(f) => [first(f, "email"), first(f, "phone"), first(f, "linkedinUrl") && t("form.linkedin")]} open={groupOpen("contact")}>
          <ContactFields d={d} fe={fe} countryDefault={countryDefault} />
        </Section>

        <Section icon={Sparkles} title={t("form.matchingTitle")} summary={t("form.matchingSummary")}
          describe={(f) => [
            first(f, "seniority") && tg(`labels.seniority.${first(f, "seniority") as keyof typeof SENIORITY}`),
            first(f, "yearsExperience") && t("detail.years", { count: Number(first(f, "yearsExperience")) }),
            listCount(f, "skills") && t("form.summarySkills", { count: listCount(f, "skills") }),
            (f.workArrangements ?? []).map((v) => tg(`labels.arrangement.${v as keyof typeof ARRANGEMENT}`)).join(", "),
            first(f, "locationCity"),
          ]}
          open={groupOpen("matching")}>
          <MatchingFields d={d} fe={fe} />
          <LocationGroup d={d} fe={fe} countryDefault={countryDefault} />
        </Section>

        <Section icon={BriefcaseBusiness} title={t("form.experienceTitle")} summary={t("form.experienceSummary")} describe={(f) => [roleCount(f) && t("form.summaryRoles", { count: roleCount(f) })]} open={groupOpen("experience")}>
          <ExperienceFields d={d} fe={fe} />
        </Section>

        <Section icon={Wallet} title={t("form.moreDetails")} summary={t("form.moreDetailsHint")} describe={(f) => [(first(f, "salaryMin") || first(f, "salaryMax")) && `${first(f, "salaryCurrency") ?? ""} ${[first(f, "salaryMin"), first(f, "salaryMax")].filter(Boolean).join("–")}`, first(f, "availableFrom")]} open={groupOpen("details")}>
          <PayFields d={d} fe={fe} />
          <SummaryField d={d} fe={fe} />
        </Section>

        <Section icon={Globe} title={t("form.mobilityTitle")} summary={t("form.mobilityBody")}
          describe={(f) => [
            first(f, "travelAvailability") && t(`mobility.travel.${first(f, "travelAvailability") as (typeof TRAVEL)[number]}`),
            first(f, "relocationScope") && t(`mobility.relocation.${first(f, "relocationScope") as (typeof RELOCATION)[number]}`),
            first(f, "hasPassport") && t(`mobility.passport.${first(f, "hasPassport") as "yes" | "no"}`),
          ]}
          open={groupOpen("mobility")}>
          <MobilityFields d={d} fe={fe} />
        </Section>

        <Section icon={NotebookPen} title={t("form.notesTitle")} summary={t("form.notesSummary")} describe={(f) => [first(f, "sourceDetail"), first(f, "notes")]} open={groupOpen("notes")}>
          <NotesFields d={d} fe={fe} />
        </Section>
      </div>

      {/* Where the candidate came from is known: a resume import says so, everything else here is manual. */}
      {isNew ? <input type="hidden" name="source" value={d.source ?? "manual"} /> : null}
      <input type="hidden" name="tags" value={d.tags ?? ""} />

      {isNew ? <ConfirmCheckbox name="authorizationConfirmed" error={fe?.authorizationConfirmed}>{t("form.authorization")}</ConfirmCheckbox> : null}
      <FormMessage state={state} />
      {/* Plain save comes first in the DOM so Enter in a field never turns matching on; row-reverse puts it on the right. */}
      <div className="flex flex-col gap-2 sm:flex-row-reverse sm:justify-start">
        <SubmitButton name="intent" value="save">{submitLabel}</SubmitButton>
        {isNew && expanded ? (
          <SubmitButton variant="secondary" name="intent" value="activate">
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
