"use client";

import { useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ChevronDown, ChevronLeft, CircleAlert, Loader2, ShieldOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { StatusPill } from "@/components/shared/status-pill";
import { REFERRAL_STATUS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { useFormatter, useGlobalT, useT } from "@/i18n/client";
import { fileClaim, getClaimEvidenceFiles, removeClaimEvidence, uploadClaimEvidence } from "../actions";
import { CLAIM_EVIDENCE_MAX_BYTES, CLAIM_EVIDENCE_MAX_FILES, CLAIM_EVIDENCE_TYPES, fileClaimSchema } from "../schemas";
import type { EvidenceReferralOption } from "../queries";
import { BusinessDeadline } from "./business-deadline";
import { EvidenceUploader, useEvidenceUploads } from "@/features/hire-reports/components/evidence-uploads";
import { Alert } from "@/components/ui/alert";

/** Everything the objection form needs, prepared on the server for one claim-eligible referral (AC-27). */
export type ClaimContext = {
  referralId: string;
  version: number;
  /** The sourcing org (who will see the dates, evidence type and note). */
  partner: string;
  deadlineAt: string;
  deadlineLeft: number | null;
  deliveredAt: string;
  options: (EvidenceReferralOption & { revoked?: boolean })[];
  /** N2 (BR-20): the referral's look-back in months (its ownership window; 6 for legacy referrals). */
  lookbackMonths: number;
  /** The server's lower bound (ET date, YYYY-MM-DD); the same rule the claim RPC enforces. */
  priorDateMin: string | null;
  /** Committed under a terms version: the hint names its window. */
  snapshot: boolean;
};

const ET = "America/Toronto";

/** The delivery's calendar date in Toronto as YYYY-MM-DD (en-CA formats ISO-like). */
const etDay = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: ET, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
const ymd = (d: Date) => d.toISOString().slice(0, 10);
/**
 * Allowed prior-process dates (PD-028, N2 BR-20): from delivery − the look-back months (inclusive,
 * end-of-month clamped, ET) to the day before delivery. The server's bound wins when it sent one.
 */
export function priorDateRange(deliveredAt: string, months = 6, serverMin: string | null = null) {
  const [y, m, d] = etDay(deliveredAt).split("-").map(Number);
  const max = new Date(Date.UTC(y, m - 1, d - 1));
  const lastDay = new Date(Date.UTC(y, m - 1 - months + 1, 0)).getUTCDate();
  const min = new Date(Date.UTC(y, m - 1 - months, Math.min(d, lastDay)));
  const minIso = serverMin && /^\d{4}-\d{2}-\d{2}$/.test(serverMin) ? serverMin : ymd(min);
  return { min: minIso, max: ymd(max), delivered: `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}` };
}

/**
 * S5 body: header, scrollable fields and a sticky footer. Mount it inside a DialogContent that is a
 * flex column. Uploaded-but-unfiled files are discarded when the form unmounts (the dialog closes).
 * When an earlier referral can be used, that path is preselected (no upload needed); without one, the
 * referral option isn't shown and the form goes straight to the files.
 */
export function ClaimForm({
  orgSlug,
  ctx,
  onBack,
  onCancel,
  onFiled,
  inactive = false,
}: {
  orgSlug: string;
  ctx: ClaimContext;
  onBack?: () => void;
  onCancel: () => void;
  onFiled: () => void;
  /** Kept mounted but hidden behind the decline reasons: render plain headings so the dialog has one title. */
  inactive?: boolean;
}) {
  const t = useT("referrals");
  const tg = useGlobalT();
  const f = useFormatter();
  const uid = useId();
  const range = priorDateRange(ctx.deliveredAt, ctx.lookbackMonths, ctx.priorDateMin);
  const hasOptions = ctx.options.length > 0;
  const [kind, setKind] = useState<"file" | "referral">(hasOptions ? "referral" : "file");
  const [pickedReferral, setPickedReferral] = useState<string>("");
  const [priorDate, setPriorDate] = useState("");
  const [note, setNote] = useState("");
  const [attested, setAttested] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<"files" | "referral" | "priorDate" | "attested", string>>>({});
  const [serverError, setServerError] = useState<{ text: string; windowClosed: boolean } | null>(null);
  const [pending, start] = useTransition();

  const fileButton = useRef<HTMLButtonElement>(null);
  const errorBlock = useRef<HTMLDivElement>(null);
  const dateInput = useRef<HTMLInputElement>(null);
  const attestBox = useRef<HTMLButtonElement>(null);
  const picker = useRef<HTMLDivElement>(null);
  // The window-closed message carries the deadline: recognise it by its localized prefix.
  const closedPrefix = tg("errors.claim_window_closed", { when: "\u0000" }).split("\u0000")[0];
  const filed = useRef(false);
  const uploads = useEvidenceUploads({
    upload: (file) => {
      const fd = new FormData();
      fd.set("file", file);
      return uploadClaimEvidence(orgSlug, ctx.referralId, null, fd);
    },
    list: () => getClaimEvidenceFiles(orgSlug, ctx.referralId),
    remove: (fileId) => void removeClaimEvidence(orgSlug, { fileId }),
    filedRef: filed,
    types: CLAIM_EVIDENCE_TYPES,
    maxBytes: CLAIM_EVIDENCE_MAX_BYTES,
    maxFiles: CLAIM_EVIDENCE_MAX_FILES,
    // After the deadline a retry can't succeed: the row can only be removed, and the way back is offered (P7).
    onUploadError: (error) => {
      const closed = error.startsWith(closedPrefix);
      if (error) setServerError({ text: error, windowClosed: closed });
      return closed ? "rejected" : "failed";
    },
  });

  // EC-4: the file path can only be filed once every attached file is ready.
  const u = uploads.state;
  const blockReason =
    kind !== "file"
      ? null
      : u.count === 0
        ? t("claim.file.none")
        : u.rejected
          ? t("claim.file.removeRejected")
          : u.failed
            ? t("claim.file.retryOrRemove")
            : u.notReady
              ? t("claim.file.waiting", { count: u.notReady })
              : null;
  const statusId = `${uid}-status`;

  const submit = () => {
    const input = {
      referralId: ctx.referralId,
      version: ctx.version,
      evidenceKind: kind,
      fileIds: kind === "file" ? u.readyIds : [],
      evidenceReferralId: kind === "referral" ? pickedReferral || undefined : undefined,
      priorProcessDate: kind === "file" ? priorDate || undefined : undefined,
      attested,
      note: note.trim(),
    };
    // Same schema as the server; messages from the spec's form copy.
    const next: typeof errors = {};
    const parsed = fileClaimSchema.safeParse(input);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const p = issue.path[0];
        if (p === "attested") next.attested = t("claim.validation.attestationRequired");
        else if (p === "fileIds") next.files = t("claim.validation.evidenceRequired");
        else if (p === "evidenceReferralId") next.referral = t("claim.validation.evidenceRequired");
        else if (p === "priorProcessDate") next.priorDate = t("claim.validation.priorDateRequired");
      }
    }
    if (kind === "file" && priorDate && !next.priorDate) {
      if (priorDate >= range.delivered) next.priorDate = t("claim.validation.priorDateAfterDelivery", { date: f.date(range.delivered) });
      else if (priorDate < range.min) next.priorDate = t("claim.validation.priorDateTooOld", { date: f.date(range.min), count: ctx.lookbackMonths });
    }
    setErrors(next);
    if (Object.keys(next).length) {
      // Focus the first invalid control: the file button, the first picker option, the date, then the attestation.
      const firstRadio = picker.current?.querySelector<HTMLButtonElement>("button[role=radio]:not([disabled])") ?? null;
      const first = next.files ? fileButton.current : next.referral ? firstRadio : next.priorDate ? dateInput.current : attestBox.current;
      requestAnimationFrame(() => first?.focus());
      return;
    }
    start(async () => {
      setServerError(null);
      const r = await fileClaim(orgSlug, input);
      if (!r.ok) {
        const fe = r.fieldErrors;
        if (fe && Object.keys(fe).length) {
          setErrors({
            attested: fe.attested ? t("claim.validation.attestationRequired") : undefined,
            files: fe.fileIds ? t("claim.validation.evidenceRequired") : undefined,
            referral: fe.evidenceReferralId ? t("claim.validation.evidenceRequired") : undefined,
            priorDate: fe.priorProcessDate ? t("claim.validation.priorDateRequired") : undefined,
          });
          return;
        }
        // The window-closed message carries the deadline; offer the way back to the other reasons.
        setServerError({ text: r.error, windowClosed: r.error.startsWith(closedPrefix) });
        requestAnimationFrame(() => errorBlock.current?.focus());
        return;
      }
      filed.current = true;
      toast.success(t("claim.messages.filed", { partner: ctx.partner, when: f.etDateTime(r.data?.contestDeadlineAt ?? ctx.deadlineAt) }));
      onFiled();
    });
  };

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto px-6 pt-6 pb-4">
        {onBack ? (
          <Button data-claim-back variant="ghost" size="sm" className="-ml-3 mb-2 min-h-11 sm:min-h-8" onClick={onBack}>
            <ChevronLeft className="size-4" aria-hidden /> {t("claim.back")}
          </Button>
        ) : null}
        {inactive ? (
          <h2 className="pr-8 text-lg leading-snug font-semibold">{t("claim.title")}</h2>
        ) : (
          <DialogTitle className="pr-8 leading-snug">{t("claim.title")}</DialogTitle>
        )}
        {inactive ? (
          <p className="mt-2 text-sm text-muted-foreground">{t("claim.description", { partner: ctx.partner })}</p>
        ) : (
          <DialogDescription className="mt-2">{t("claim.description", { partner: ctx.partner })}</DialogDescription>
        )}
        {/* The only place the deadline is shown (it also bounds the uploads, see "What counts as evidence?"). */}
        <BusinessDeadline className="mt-3" label={t("claim.deadlineLabel")} at={ctx.deadlineAt} left={ctx.deadlineLeft} />

        {serverError ? (
          <Alert
            ref={errorBlock}
            tabIndex={-1}
            tone="danger"
            icon={CircleAlert}
            className="mt-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
            action={serverError.windowClosed && onBack ? (
              <Button variant="outline" size="sm" className="min-h-11 sm:min-h-8" onClick={onBack}>{t("claim.back")}</Button>
            ) : undefined}
          >
            <p>{serverError.text}</p>
          </Alert>
        ) : null}

        <div className="mt-5 grid gap-5">
          {/* Evidence type: only offered when an earlier referral can be used (then preselected). */}
          {hasOptions ? (
            <fieldset className="grid gap-2">
              <legend className="mb-2 text-sm font-medium">{t("claim.evidenceType")}</legend>
              <RadioGroup value={kind} onValueChange={(v) => setKind(v as "file" | "referral")} className="gap-2" aria-label={t("claim.evidenceType")}>
                <Label className="flex min-h-11 items-start gap-3 rounded-2xl border border-border/60 p-3 font-normal has-[[data-state=checked]]:border-foreground">
                  <RadioGroupItem value="referral" className="mt-0.5" />
                  <span className="text-sm font-medium">{t("claim.evidenceReferral")}</span>
                </Label>
                <Label className="flex min-h-11 items-start gap-3 rounded-2xl border border-border/60 p-3 font-normal has-[[data-state=checked]]:border-foreground">
                  <RadioGroupItem value="file" className="mt-0.5" />
                  <span className="text-sm font-medium">{t("claim.evidenceFile")}</span>
                </Label>
              </RadioGroup>
            </fieldset>
          ) : null}
          <ClaimEvidenceHelp hasOptions={hasOptions} lookbackMonths={ctx.snapshot ? ctx.lookbackMonths : null} />

          {kind === "file" ? (
            <>
              <div className="grid gap-2">
                <p className="text-sm font-medium" id={`${uid}-files-label`}>{t("claim.files")}</p>
                <p id={`${uid}-files-hint`} className="text-xs text-muted-foreground">{t("claim.filesHint")}</p>
                <EvidenceUploader
                  uploads={uploads}
                  maxFiles={CLAIM_EVIDENCE_MAX_FILES}
                  labelId={`${uid}-files-label`}
                  describedBy={`${uid}-files-hint`}
                  error={errors.files}
                  onPickError={(e) => setErrors((x) => ({ ...x, files: e }))}
                  buttonRef={fileButton}
                />
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor={`${uid}-date`} className="text-sm font-medium">{t("claim.priorDate")}</Label>
                <Input
                  ref={dateInput}
                  id={`${uid}-date`}
                  type="date"
                  min={range.min}
                  max={range.max}
                  value={priorDate}
                  onChange={(e) => setPriorDate(e.target.value)}
                  aria-invalid={errors.priorDate ? true : undefined}
                  aria-describedby={errors.priorDate ? `${uid}-date-error ${uid}-date-hint` : undefined}
                  className="h-11 max-w-xs sm:h-10"
                />
                {/* The allowed range only when the date is refused (the picker already enforces it). */}
                {errors.priorDate ? (
                  <>
                    <p id={`${uid}-date-error`} role="alert" className="text-xs font-medium text-danger">{errors.priorDate}</p>
                    <p id={`${uid}-date-hint`} className="text-xs text-muted-foreground">{t("claim.priorDateHint", { from: f.date(range.min), to: f.date(range.max) })}</p>
                  </>
                ) : null}
              </div>
            </>
          ) : (
            <div className="grid gap-2">
              <p id={`${uid}-pick-label`} className="text-sm font-medium">{t("claim.pickReferral")}</p>
              <RadioGroup
                ref={picker}
                value={pickedReferral}
                onValueChange={setPickedReferral}
                aria-labelledby={`${uid}-pick-label`}
                aria-invalid={errors.referral ? true : undefined}
                aria-describedby={errors.referral ? `${uid}-pick-error` : undefined}
                className="gap-2"
              >
                {ctx.options.map((o) => (
                  <Label key={o.referral_id} className="flex min-h-11 items-start gap-3 rounded-2xl border border-border/60 p-3 font-normal has-[[data-state=checked]]:border-foreground">
                    <RadioGroupItem value={o.referral_id} className="mt-0.5" />
                    <span className="grid min-w-0 flex-1 gap-1.5">
                      <span className="text-sm text-pretty">
                        {t("claim.pickerOption", { candidate: o.candidate_label, job: o.job_title, partner: o.source_org_name, date: f.etDate(o.delivered_at) })}
                      </span>
                      <span className="flex flex-wrap items-center gap-2">
                        <StatusPill tone={REFERRAL_STATUS[o.status as keyof typeof REFERRAL_STATUS]?.tone ?? "neutral"} label={tg(`labels.referralStatus.${o.status}` as Parameters<typeof tg>[0])} className="text-xs" />
                        {o.revoked ? <span className="inline-flex items-center gap-1 text-xs text-danger"><ShieldOff className="size-3" aria-hidden />{t("queue.revoked")}</span> : null}
                      </span>
                    </span>
                  </Label>
                ))}
              </RadioGroup>
              {errors.referral ? <p id={`${uid}-pick-error`} role="alert" className="text-xs font-medium text-danger">{errors.referral}</p> : null}
              {pickedReferral ? (
                <p className="text-sm text-muted-foreground">
                  {t("claim.priorDateFromReferral", { date: f.etDate(ctx.options.find((o) => o.referral_id === pickedReferral)?.delivered_at) })}
                </p>
              ) : null}
            </div>
          )}

          <div className="grid gap-1.5">
            <Label htmlFor={`${uid}-note`} className="text-sm font-medium">{t("claim.note")}</Label>
            <Textarea id={`${uid}-note`} value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={2000} aria-describedby={`${uid}-note-hint`} />
            <p id={`${uid}-note-hint`} className="text-xs text-muted-foreground">{t("claim.noteHint", { partner: ctx.partner })}</p>
          </div>

          <div className="grid gap-1.5">
            <Label className="flex min-h-11 items-start gap-2.5 rounded-2xl bg-muted/50 p-3 leading-5 font-normal">
              <Checkbox
                ref={attestBox}
                checked={attested}
                onCheckedChange={(v) => setAttested(v === true)}
                className="mt-0.5"
                aria-invalid={errors.attested ? true : undefined}
                aria-describedby={errors.attested ? `${uid}-attest-error` : undefined}
              />
              <span className="text-sm">{t("claim.attestation")}</span>
            </Label>
            {errors.attested ? <p id={`${uid}-attest-error`} role="alert" className="text-xs font-medium text-danger">{errors.attested}</p> : null}
          </div>
        </div>
      </div>

      <div className="grid gap-2 border-t border-border/60 bg-background px-6 py-4">
        {blockReason ? <p id={statusId} className="text-sm text-muted-foreground">{blockReason}</p> : null}
        <div className="flex flex-col gap-2 sm:flex-row-reverse sm:justify-start">
          <Button variant="destructive" className="min-h-11 sm:min-h-10" disabled={pending || !!blockReason} aria-describedby={blockReason ? statusId : undefined} onClick={submit}>
            {pending ? <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> : null}
            {pending ? t("claim.submitting") : t("claim.submit")}
          </Button>
          <Button variant="outline" className="min-h-11 sm:min-h-10" disabled={pending} onClick={onCancel}>{tg("common.actions.cancel")}</Button>
        </div>
      </div>
    </>
  );
}

/** "What counts as evidence?" for an objection: the guidance that used to sit under every option, collapsed. */
function ClaimEvidenceHelp({ hasOptions, lookbackMonths }: { hasOptions: boolean; lookbackMonths: number | null }) {
  const t = useT("referrals");
  return (
    <details className={cn("group text-xs text-muted-foreground", hasOptions && "-mt-2")}>
      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1 rounded-md font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8 [&::-webkit-details-marker]:hidden">
        <ChevronDown className="size-3.5 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
        {t("hireReport.evidenceHelp")}
      </summary>
      <ul className="mt-1 grid list-disc gap-1 pl-5 text-pretty">
        {hasOptions ? <li>{t("claim.evidenceReferralHint")}</li> : null}
        <li>{t("claim.evidenceFileHint")}</li>
        <li>{t("claim.filesDeadlineRule")}</li>
        {lookbackMonths !== null ? <li>{t("claim.priorDateWindowHint", { count: lookbackMonths })}</li> : null}
      </ul>
    </details>
  );
}

/**
 * Standalone S5 (referral page action bar, and the review panel footer for revoked referrals):
 * opens the objection form directly, with no "Back to decline reasons".
 */
export function PriorPresentationClaimDialog({ orgSlug, ctx, triggerClassName, onFiled }: { orgSlug: string; ctx: ClaimContext; triggerClassName?: string; onFiled?: () => void }) {
  const t = useT("referrals");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" title={t("claim.title")} className={cn("min-h-11 w-full sm:min-h-0 sm:w-auto", triggerClassName)}>{t("claim.trigger")}</Button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden rounded-3xl p-0 sm:max-w-lg">
        <ClaimForm
          orgSlug={orgSlug}
          ctx={ctx}
          onCancel={() => setOpen(false)}
          onFiled={() => {
            setOpen(false);
            if (onFiled) onFiled();
            else router.refresh();
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
