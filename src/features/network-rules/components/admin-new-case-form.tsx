"use client";

import { useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CircleAlert, Info, Link2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Combobox } from "@/components/shared/combobox";
import { NativeSelect } from "@/components/shared/native-select";
import { useGlobalT, useT } from "@/i18n/client";
import { lookupReferralSummary, type ReferralSummary } from "@/features/admin/actions";
import { openConductCase } from "../admin-actions";
import { CONDUCT_CATEGORIES, type ConductCategory } from "../domain";
import { EvidenceUploadList, useEvidenceBlockReason, type EvidenceState } from "./evidence-upload-list";
import { TextField, useLengthError } from "./admin-case-shared";
import { Alert } from "@/components/ui/alert";

type Source = "confirmation_invalid" | "objection_fabricated" | "other";

/**
 * S18 admin-initiated case (BR-24): org (prefilled from ?org=), category (also the admin category),
 * source, optional referral (pasted link or id: there is no admin referral list per org yet; on blur it
 * shows what the id points to), an admin-internal description and optional files. Opens the case page in state `new`.
 */
export function AdminNewCaseForm({ orgs, defaultOrgId }: { orgs: { id: string; name: string }[]; defaultOrgId: string | null }) {
  const t = useT("admin");
  const tc = useT("common");
  const tg = useGlobalT();
  const uid = useId();
  const len = useLengthError();
  const router = useRouter();
  const [orgId, setOrgId] = useState(defaultOrgId ?? "");
  const [category, setCategory] = useState<ConductCategory>("other");
  const [source, setSource] = useState<Source>("other");
  const [referral, setReferral] = useState("");
  // What the pasted id resolved to; only shown while it still matches the field.
  const [found, setFound] = useState<{ input: string; referralId: string | null; summary: ReferralSummary | null } | null>(null);
  const [looking, startLookup] = useTransition();
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState<EvidenceState | null>(null);
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [alert, setAlert] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const filedRef = useRef(false);
  const blockReason = useEvidenceBlockReason(files);

  // The server parses the pasted link or id; the form only shows what it answered for the current text.
  const typed = referral.trim();
  const current = found && found.input === typed ? found : null;
  const resolved = current?.referralId ? current.summary : undefined;
  const lookup = () => {
    if (!typed || current) return;
    startLookup(async () => {
      const r = await lookupReferralSummary(typed);
      if (r.ok && r.data) setFound({ input: typed, ...r.data });
    });
  };

  const submit = () => {
    // The raw text goes to the server, which parses and validates it.
    const input = { orgId, category, adminSource: source, referralId: typed || null, description, fileIds: files?.readyIds ?? [] };
    const e = { org: orgId ? null : tg("errors.invalidFields"), referral: current && !current.referralId ? tg("errors.invalidId") : null, description: len(description, 20, 4000) };
    setErrors(e);
    if (Object.values(e).some(Boolean)) return;
    start(async () => {
      const r = await openConductCase(input);
      if (!r.ok || !r.data) return setAlert(!r.ok ? r.error : tg("errors.generic"));
      filedRef.current = true;
      toast.success(t("conduct.newCaseCreated"));
      router.push(`/admin/disputes/conduct/${r.data.caseId}`);
    });
  };

  return (
    <div className="grid gap-5">
      {alert ? (
        <Alert tone="danger" icon={CircleAlert}>{alert}</Alert>
      ) : null}
      <div className="grid gap-1.5">
        <Label htmlFor={`${uid}-org`} className="text-sm font-medium">{t("conduct.newCaseOrg")}</Label>
        <Combobox id={`${uid}-org`} name="org" value={orgId} onChange={setOrgId} options={orgs.map((o) => ({ value: o.id, label: o.name }))} placeholder={t("conduct.newCaseOrg")} searchPlaceholder={tc("location.search")} emptyText={tc("location.noResults")} invalid={!!errors.org} />
        {errors.org ? <p role="alert" className="text-xs font-medium text-danger">{errors.org}</p> : null}
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor={`${uid}-cat`} className="text-sm font-medium">{t("conduct.newCaseCategory")}</Label>
        <NativeSelect id={`${uid}-cat`} value={category} onChange={(e) => setCategory(e.target.value as ConductCategory)}>
          {CONDUCT_CATEGORIES.map((c) => <option key={c} value={c}>{tg(`labels.conductCategory.${c}`)}</option>)}
        </NativeSelect>
      </div>
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">{t("conduct.newCaseSource")}</legend>
        <RadioGroup value={source} onValueChange={(v) => setSource(v as Source)} className="gap-2" aria-label={t("conduct.newCaseSource")}>
          {([["confirmation_invalid", "rd029"], ["objection_fabricated", "n1"], ["other", "other"]] as const).map(([v, k]) => (
            <Label key={v} className="flex min-h-11 items-center gap-3 rounded-2xl border border-border/60 px-3 font-normal has-[[data-state=checked]]:border-foreground">
              <RadioGroupItem value={v} /> {t(`conduct.source.${k}`)}
            </Label>
          ))}
        </RadioGroup>
      </fieldset>
      <div className="grid gap-1.5">
        <Label htmlFor={`${uid}-ref`} className="text-sm font-medium">{t("conduct.newCaseReferral")}</Label>
        <Input id={`${uid}-ref`} value={referral} autoComplete="off" onChange={(e) => setReferral(e.target.value)} onBlur={lookup} aria-invalid={errors.referral ? true : undefined} aria-describedby={errors.referral ? `${uid}-ref-error` : `${uid}-ref-hint`} />
        {errors.referral ? (
          <p id={`${uid}-ref-error`} role="alert" className="text-xs font-medium text-danger">{errors.referral}</p>
        ) : (
          <div id={`${uid}-ref-hint`} aria-live="polite" className="grid gap-1 text-xs text-muted-foreground">
            {looking ? (
              <p className="flex items-center gap-1.5"><Loader2 className="size-3.5 animate-spin motion-reduce:animate-none" aria-hidden />{t("conduct.newCaseReferralChecking")}</p>
            ) : resolved ? (
              <>
                <p className="flex items-start gap-1.5 text-foreground"><Link2 className="mt-px size-3.5 shrink-0" aria-hidden />{t("conduct.newCaseReferralFound", { job: resolved.jobTitle, source: resolved.sourcingOrg, target: resolved.hiringOrg })}</p>
                {orgId && orgId !== resolved.sourcingOrgId && orgId !== resolved.hiringOrgId ? (
                  <p className="flex items-start gap-1.5"><Info className="mt-px size-3.5 shrink-0" aria-hidden />{t("conduct.newCaseReferralOtherOrg")}</p>
                ) : null}
              </>
            ) : resolved === null ? (
              <p className="font-medium text-danger">{t("conduct.newCaseReferralNotFound")}</p>
            ) : (
              <p>{t("conduct.newCaseReferralHint")}</p>
            )}
          </div>
        )}
      </div>
      <TextField label={t("conduct.newCaseDescription")} hint={t("conduct.newCaseDescriptionHint")} value={description} onChange={setDescription} max={4000} rows={6} error={errors.description} required />
      <EvidenceUploadList admin label={t("conduct.newCaseFiles")} hint={tg("network.report.filesHint")} onChange={setFiles} filedRef={filedRef} />
      <div className="grid gap-2">
        {blockReason ? <p id={`${uid}-status`} className="text-sm text-muted-foreground">{blockReason}</p> : null}
        <Button className="min-h-11 justify-self-start sm:min-h-10" disabled={pending || !!blockReason} aria-describedby={blockReason ? `${uid}-status` : undefined} onClick={submit}>
          {pending ? <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> : null}
          {t("conduct.newCaseSubmit")}
        </Button>
      </div>
    </div>
  );
}
