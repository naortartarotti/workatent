"use client";

import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { Pencil } from "lucide-react";
import { toast } from "sonner";
import { ActionForm } from "@/components/shared/action-form";
import { SubmitButton } from "@/components/shared/submit-button";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { updateCandidateSection, type CandidateSection } from "../actions";
import {
  ContactFields, ExperienceFields, LocationGroup, MatchingFields, MobilityFields, NotesFields, PayFields, SummaryField,
  type CandidateDefaults, type FieldErrors,
} from "./candidate-fields";

type Target = { orgSlug: string; candidateId: string; section: CandidateSection; defaults: CandidateDefaults; countryDefault?: string };

function Fields({ section, d, fe, countryDefault }: { section: CandidateSection; d: CandidateDefaults; fe: FieldErrors; countryDefault?: string }) {
  const t = useT("candidates");
  switch (section) {
    case "contact":
      return (
        <>
          <FormField id="fullName" label={t("form.fullName")} error={fe?.fullName} required>
            <Input id="fullName" name="fullName" defaultValue={d.fullName} required autoComplete="off" />
          </FormField>
          <ContactFields d={d} fe={fe} countryDefault={countryDefault} />
          <LocationGroup d={d} fe={fe} countryDefault={countryDefault} />
        </>
      );
    case "about":
      return <SummaryField d={d} fe={fe} rows={8} />;
    case "matching":
      return <MatchingFields d={d} fe={fe} />;
    case "experience":
      return <ExperienceFields d={d} fe={fe} />;
    case "pay":
      return <PayFields d={d} fe={fe} />;
    case "mobility":
      return <MobilityFields d={d} fe={fe} />;
    case "notes":
      return <NotesFields d={d} fe={fe} />;
  }
}

/** The fields of one section with Save / Cancel. Mounted only while editing, so each edit starts clean. */
function SectionForm({ orgSlug, candidateId, section, defaults, countryDefault, onDone }: Target & { onDone: () => void }) {
  const tc = useT("common");
  const [state, formAction] = useActionState(updateCandidateSection.bind(null, orgSlug, candidateId, section), null);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>("input:not([type=hidden]), textarea, button[role=radio], [role=combobox]")?.focus();
  }, []);
  useEffect(() => {
    if (state?.ok) {
      if (state.message) toast.success(state.message);
      onDone();
    }
  }, [state, onDone]);
  const fe = state && !state.ok ? state.fieldErrors : undefined;
  return (
    <ActionForm action={formAction} noValidate className="grid gap-5">
      <div ref={ref} className="grid gap-5">
        <Fields section={section} d={defaults} fe={fe} countryDefault={countryDefault} />
      </div>
      {state && !state.ok ? (
        <Alert tone="danger" role="alert">
          {state.error}
        </Alert>
      ) : null}
      <div className="flex flex-col-reverse gap-2 border-t border-border/60 pt-4 sm:flex-row sm:justify-end">
        <Button type="button" variant="ghost" onClick={onDone}>
          {tc("actions.cancel")}
        </Button>
        <SubmitButton>{tc("actions.save")}</SubmitButton>
      </div>
    </ActionForm>
  );
}

function EditButton({ label, onClick, className }: { label: string; onClick: () => void; className?: string }) {
  const tc = useT("common");
  return (
    <Button type="button" variant="ghost" size="sm" onClick={onClick} aria-label={`${tc("actions.edit")} · ${label}`} className={cn("text-muted-foreground hover:text-foreground", className)}>
      <Pencil className="size-3.5" aria-hidden /> {tc("actions.edit")}
    </Button>
  );
}

/**
 * A profile panel that reads as plain text and turns into its own small form on "Edit".
 * `children` is the read view, rendered on the server.
 */
export function EditableSection({ title, editable, className, children, ...target }: Target & { title: string; editable: boolean; className?: string; children: ReactNode }) {
  const [editing, setEditing] = useState(false);
  const editRef = useRef<HTMLDivElement>(null);
  const done = () => {
    setEditing(false);
    requestAnimationFrame(() => editRef.current?.querySelector("button")?.focus());
  };
  return (
    <section className={cn("rounded-3xl border border-card-border bg-card p-6 shadow-card", editing && "ring-2 ring-ring/30", className)} aria-label={title}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h2 className="min-w-0 text-lg font-semibold tracking-tight">{title}</h2>
        <div ref={editRef}>{editable && !editing ? <EditButton label={title} onClick={() => setEditing(true)} className="-mr-2" /> : null}</div>
      </div>
      {editing ? <SectionForm {...target} onDone={done} /> : children}
    </section>
  );
}

/** "Edit" that opens the section's form in a side sheet: for the narrow profile card. */
export function EditSectionSheet({ title, description, ...target }: Target & { title: string; description?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <EditButton label={title} onClick={() => setOpen(true)} className="-mr-2 h-7" />
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="w-full overflow-y-auto px-6 pt-6 sm:max-w-lg">
          <SheetHeader className="mb-4 p-0">
            <SheetTitle>{title}</SheetTitle>
            {description ? <SheetDescription>{description}</SheetDescription> : null}
          </SheetHeader>
          {open ? <SectionForm {...target} onDone={() => setOpen(false)} /> : null}
        </SheetContent>
      </Sheet>
    </>
  );
}
