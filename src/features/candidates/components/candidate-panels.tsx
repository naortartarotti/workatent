"use client";

import { ActionForm } from "@/components/shared/action-form";

import { useActionState, useCallback, useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { MoreHorizontal, Download, FileText, ShieldCheck, ShieldOff, Sparkles, Trash2, Upload } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { ConfirmCheckbox } from "@/components/shared/confirm-checkbox";
import { FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { StatusPill } from "@/components/shared/status-pill";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { useFormatter, useT } from "@/i18n/client";
import {
  anonymizeCandidate,
  authorizeAndActivate,
  deleteDocument,
  getDocumentUrl,
  revokeConsent,
  setCandidateStatus,
  uploadDocument,
} from "../actions";

type Status = "draft" | "active_for_matching" | "unavailable" | "archived" | "deleted";

const TOAST_STATUSES = ["active_for_matching", "unavailable", "archived"] as const;
const hasToast = (s: string): s is (typeof TOAST_STATUSES)[number] => (TOAST_STATUSES as readonly string[]).includes(s);

/** The authorization checkbox in a modal; confirming it turns matching on. Mounted only while open. */
function ActivateForm({ orgSlug, candidateId, onDone }: { orgSlug: string; candidateId: string; onDone: () => void }) {
  const t = useT("candidates");
  const tc = useT("common");
  const [state, action] = useActionState(authorizeAndActivate.bind(null, orgSlug), null);
  useEffect(() => {
    if (state?.ok) {
      toast.success(state.message ?? t("setup.toast.active_for_matching"));
      onDone();
    }
  }, [state, onDone, t]);
  const fe = state && !state.ok ? state.fieldErrors : undefined;
  return (
    <ActionForm action={action} noValidate className="grid gap-4">
      <input type="hidden" name="candidateId" value={candidateId} />
      <ConfirmCheckbox name="authorizationConfirmed" error={fe?.authorizationConfirmed}>{t("form.authorization")}</ConfirmCheckbox>
      {state && !state.ok ? <FormMessage state={state} /> : null}
      <DialogFooter className="gap-2 pt-2">
        <DialogClose asChild>
          <Button type="button" variant="ghost">{tc("actions.cancel")}</Button>
        </DialogClose>
        <SubmitButton>
          <ShieldCheck className="size-4" aria-hidden /> {t("setup.turnOn")}
        </SubmitButton>
      </DialogFooter>
    </ActionForm>
  );
}

/**
 * One-line banner while matching is off. The button turns matching on right away when an
 * authorization was confirmed; otherwise (imports) it opens a modal to confirm it first.
 */
export function MatchingSetup({
  orgSlug,
  candidateId,
  firstName,
  status,
  hasPermission,
  canWrite,
}: {
  orgSlug: string;
  candidateId: string;
  firstName: string;
  status: Status;
  hasPermission: boolean;
  canWrite: boolean;
}) {
  const t = useT("candidates");
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  if (status === "deleted" || status === "active_for_matching") return null;

  const paused = status === "unavailable" || status === "archived";
  const turnOn = () => {
    if (!hasPermission) return setOpen(true);
    start(async () => {
      const r = await setCandidateStatus(orgSlug, { candidateId, status: "active_for_matching" });
      if (r.ok) toast.success(t("setup.toast.active_for_matching"));
      else toast.error(r.error);
    });
  };
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-3xl border border-card-border bg-card px-5 py-3.5 shadow-card">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground" aria-hidden>
        <Sparkles className="size-4" />
      </span>
      <p className="min-w-0 flex-1 text-sm">
        <span className="font-medium">{paused ? t("setup.pausedTitle", { name: firstName }) : t("setup.getMatchedTitle", { name: firstName })}</span>
        <span className="hidden text-muted-foreground xl:inline"> · {paused ? t("setup.pausedBody") : t("setup.bannerBody")}</span>
      </p>
      {canWrite ? (
        <Button onClick={turnOn} disabled={pending} className="shrink-0">
          <ShieldCheck className="size-4" aria-hidden /> {paused ? t("setup.turnBackOn") : t("setup.turnOn")}
        </Button>
      ) : null}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-3xl sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("setup.modalTitle", { name: firstName })}</DialogTitle>
            <DialogDescription>{t("setup.modalBody", { name: firstName })}</DialogDescription>
          </DialogHeader>
          {open ? <ActivateForm orgSlug={orgSlug} candidateId={candidateId} onDone={close} /> : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** Header "⋯" menu: the less common status moves (pause / archive). */
export function CandidateStatusMenu({ orgSlug, candidateId, status }: { orgSlug: string; candidateId: string; status: Status }) {
  const t = useT("candidates");
  const [pending, start] = useTransition();
  const moves = [
    ...(status === "active_for_matching" ? [{ to: "unavailable", label: t("setup.pause") }] : []),
    ...(status !== "archived" && status !== "deleted" ? [{ to: "archived", label: t("setup.archive") }] : []),
  ];
  if (!moves.length) return null;
  const run = (next: string) =>
    start(async () => {
      const r = await setCandidateStatus(orgSlug, { candidateId, status: next });
      if (r.ok) toast.success(hasToast(next) ? t(`setup.toast.${next}`) : (r.message ?? t("setup.updated")));
      else toast.error(r.error);
    });
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon" disabled={pending} aria-label={t("detail.more")} title={t("detail.more")}>
          <MoreHorizontal className="size-4" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44 rounded-2xl p-1.5">
        {moves.map((m) => (
          <DropdownMenuItem key={m.to} className="rounded-xl" onSelect={() => run(m.to)}>
            {m.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

type Consent = { id: string; kind: "processing" | "job_sharing"; obtained_at: string; revoked_at: string | null };

/** Confirmed authorizations, and the way to withdraw one when the candidate changes their mind. */
export function ConsentPanel({ orgSlug, consents, canWrite }: { orgSlug: string; consents: Consent[]; canWrite: boolean }) {
  const t = useT("candidates");
  const f = useFormatter();
  if (!consents.length) return <p className="text-sm text-muted-foreground">{t("consent.none")}</p>;
  return (
    <ul className="-my-1 divide-y divide-border/60">
      {consents.map((c) => (
        <li key={c.id} className="flex items-center gap-3 py-3 first:pt-1 last:pb-1">
          <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", c.revoked_at ? "bg-danger/10 text-danger" : "bg-success/10 text-success")} aria-hidden>
            {c.revoked_at ? <ShieldOff className="size-4" /> : <ShieldCheck className="size-4" />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">{c.kind === "processing" ? t("consent.processing") : t("consent.jobSharing")}</p>
            <p className="text-xs text-muted-foreground">
              {c.revoked_at ? t("consent.revokedOn", { date: f.date(c.revoked_at) }) : t("consent.confirmedOn", { date: f.date(c.obtained_at) })}
            </p>
          </div>
          {!c.revoked_at && canWrite ? (
            <ConfirmDialog
              trigger={<Button variant="outline" size="sm">{t("consent.revoke")}</Button>}
              title={t("consent.revokeTitle")}
              description={c.kind === "job_sharing" ? t("consent.revokeJobSharing") : t("consent.revokeProcessing")}
              confirmLabel={t("consent.revokeConfirm")}
              destructive
              reasonLabel={t("consent.reason")}
              reasonRequired
              onConfirm={(reason) => revokeConsent(orgSlug, { consentId: c.id, reason })}
            />
          ) : null}
        </li>
      ))}
    </ul>
  );
}

type Doc = { id: string; file_name: string; size_bytes: number; scan_status: "pending" | "clean" | "rejected"; created_at: string };

export function DocumentsPanel({ orgSlug, candidateId, documents, canWrite }: { orgSlug: string; candidateId: string; documents: Doc[]; canWrite: boolean }) {
  const t = useT("candidates");
  const f = useFormatter();
  const [state, action] = useActionState(uploadDocument.bind(null, orgSlug, candidateId), null);
  const [pending, start] = useTransition();
  const scanPill = (s: Doc["scan_status"]) =>
    s === "clean" ? (
      <StatusPill tone="success" label={t("documents.scanned")} />
    ) : s === "pending" ? (
      <StatusPill tone="warning" label={t("documents.scanning")} />
    ) : (
      <StatusPill tone="danger" label={t("documents.rejected")} />
    );
  return (
    <div className="grid gap-4">
      {documents.length ? (
        <ul className="grid gap-2">
          {documents.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-border p-3">
              <span className="grid size-10 place-items-center rounded-xl bg-muted" aria-hidden><FileText className="size-4" /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{d.file_name}</span>
                <span className="block text-xs text-muted-foreground">{t("documents.meta", { size: (d.size_bytes / 1024).toFixed(0), date: f.date(d.created_at) })}</span>
              </span>
              {scanPill(d.scan_status)}
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t("documents.download", { name: d.file_name })}
                disabled={pending || d.scan_status === "rejected"}
                onClick={() =>
                  start(async () => {
                    const r = await getDocumentUrl(orgSlug, d.id);
                    if (r.ok && r.data) window.location.assign(r.data.url);
                    else if (!r.ok) toast.error(r.error);
                  })
                }
              >
                <Download className="size-4" />
              </Button>
              {canWrite ? (
                <ConfirmDialog
                  trigger={<Button variant="ghost" size="icon-sm" aria-label={t("documents.delete", { name: d.file_name })}><Trash2 className="size-4" /></Button>}
                  title={t("documents.deleteTitle")}
                  description={t("documents.deleteBody")}
                  confirmLabel={t("documents.deleteConfirm")}
                  destructive
                  onConfirm={() => deleteDocument(orgSlug, d.id)}
                />
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex items-center gap-3 rounded-2xl bg-muted/50 px-4 py-4 text-sm text-muted-foreground">
          <FileText className="size-5 shrink-0" aria-hidden /> {t("documents.none")}
        </div>
      )}
      {canWrite ? (
        <ActionForm action={action} className="grid gap-2 rounded-2xl border border-dashed border-border p-3">
          <label htmlFor="file" className="sr-only">{t("documents.uploadLabel")}</label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input id="file" name="file" type="file" className="min-w-0 flex-1" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" required />
            <SubmitButton variant="secondary" className="shrink-0" pendingLabel={t("documents.uploading")}>
              <Upload className="size-4" aria-hidden /> {t("documents.upload")}
            </SubmitButton>
          </div>
          <p className="text-xs text-muted-foreground">{t("documents.uploadHint")}</p>
          <FormMessage state={state} />
        </ActionForm>
      ) : null}
    </div>
  );
}

export function AnonymizeButton({ orgSlug, candidateId }: { orgSlug: string; candidateId: string }) {
  const t = useT("candidates");
  return (
    <ConfirmDialog
      trigger={<Button variant="destructive">{t("anonymize.trigger")}</Button>}
      title={t("anonymize.title")}
      description={t("anonymize.body")}
      confirmLabel={t("anonymize.confirm")}
      destructive
      reasonLabel={t("anonymize.reason")}
      reasonRequired
      onConfirm={(reason) => anonymizeCandidate(orgSlug, { candidateId, reason })}
    />
  );
}
