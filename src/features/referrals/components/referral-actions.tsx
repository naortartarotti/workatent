"use client";

import { ActionForm } from "@/components/shared/action-form";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useActionState, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import { ArrowRight, BadgeCheck, Download, FileText, Flag, KanbanSquare, Loader2, Mail, MessageCircleQuestion, MoreHorizontal, Trophy, Unlock, X, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import type { REFERRAL_STATUS } from "@/lib/labels";
import { useT } from "@/i18n/client";
import { ReleaseDialog, WithdrawDialog } from "./release-dialogs";
import { ClaimForm, type ClaimContext } from "./claim-dialog";
import { ReportHireDialog, type HireDialogState } from "./report-hire-dialog";
import type { ReferralTerms } from "./referral-terms";
import { DeclineDialog, InfoDialog, chipReasonText } from "./review-queue";
import { getReferralDocumentUrl, resendCandidateRequest, reviewReferral, sendReferralMessage, transitionReferral } from "../actions";

/** Statuses with a button label in `referrals.actions.<status>`. */
const ACTION_STATUSES = ["under_review", "accepted", "declined", "info_requested", "withdrawn", "interviewing", "offer", "rejected", "cancelled"] as const;
type ActionStatus = (typeof ACTION_STATUSES)[number];
const hasActionLabel = (s: string): s is ActionStatus => (ACTION_STATUSES as readonly string[]).includes(s);

/** Moves that end the referral: always in the menu, after a separator, never the primary button. */
const NEGATIVE = new Set(["declined", "withdrawn", "rejected", "cancelled"]);

/**
 * What the one primary button does, decided on the server from the viewer's side and the status
 * (`to:<status>` = that transition). `null` = nothing moves it forward for this viewer right now.
 */
export type PrimaryAction = "agreement" | "resend" | "recordHire" | "reportHire" | `to:${string}` | null;

type Transition = { to_status: keyof typeof REFERRAL_STATUS; requires_reason: boolean; requires_active_agreement: boolean };
type DialogState =
  | { kind: "decline" }
  | { kind: "close"; to: string; label: string }
  | { kind: "info" }
  | { kind: "note"; to: string; label: string }
  | { kind: "withdraw" }
  | { kind: "release" }
  | { kind: "claim" }
  | { kind: "recordHire" }
  | null;

/**
 * The referral page's next-step actions (AC-1): exactly one primary button, everything else in "More actions"
 * (destructive moves last). Which actions exist is decided on the server exactly as before; this only lays them out.
 */
export function ReferralActionBar({
  orgSlug,
  referralId,
  version,
  side,
  status,
  transitions,
  primary,
  agreement,
  resend,
  withdraw,
  release,
  claim,
  recordHire,
  reportHire,
  pipelineHref,
}: {
  orgSlug: string;
  referralId: string;
  version: number;
  side: "source" | "target";
  status: string;
  /** Allowed transitions for this viewer (empty when the pipeline is locked to its owner). */
  transitions: Transition[];
  primary: PrimaryAction;
  /** Confirm-split dialog (sourcing side, agreement pending): always the primary when present. */
  agreement?: ReactNode;
  /** Resend the candidate's confirmation email (awaiting candidate). */
  resend?: boolean;
  /** Sourcing side, N1 (BR-25): release option inside Withdraw when its guards hold; `counts` = still first. */
  withdraw?: { canRelease: boolean; counts: boolean; partner: string; ownershipUntil: string };
  /** Release later, on a closed referral (`can_release`). */
  release?: { partner: string; ownershipUntil: string } | null;
  /** Hiring side: prior-presentation objection (also offered inside the Decline dialog). */
  claim?: ClaimContext | null;
  /** Hiring side: record the hire (E1). */
  recordHire?: { hire: HireDialogState; terms: ReferralTerms | null; partner: string; defaultCurrency: string } | null;
  /** Sourcing side: the Report a hire dialog (opened via `?reportHire=1` when it isn't the primary). */
  reportHire?: { node: ReactNode; href: string } | null;
  pipelineHref?: string | null;
}) {
  const t = useT("referrals");
  const tp = useT("pipeline");
  const router = useRouter();
  const [pending, start] = useTransition();
  const [dialog, setDialog] = useState<DialogState>(null);
  const close = (o: boolean) => !o && setDialog(null);

  const labelFor = (to: string) =>
    side === "source" && to === "under_review" && status === "info_requested"
      ? t("actions.markInfoProvided")
      : hasActionLabel(to) ? t(`actions.${to}`) : to;

  const runTransition = (to: string) =>
    start(async () => {
      const r = await transitionReferral(orgSlug, { referralId, to, reason: "", version });
      if (r.ok) toast.success(r.message ?? t("actions.updated"));
      else toast.error(r.error);
    });
  const runResend = () =>
    start(async () => {
      const r = await resendCandidateRequest(orgSlug, referralId);
      if (r.ok) toast.success(r.message);
      else toast.error(r.error);
    });

  /** One entry point for the primary button and the menu items. */
  const activate = (tr: Transition) => {
    const to = tr.to_status;
    if (to === "withdrawn" && side === "source" && withdraw) return setDialog({ kind: "withdraw" });
    if (to === "declined") return setDialog({ kind: "decline" });
    if (to === "rejected" || to === "cancelled") return setDialog({ kind: "close", to, label: labelFor(to) });
    if (to === "info_requested") return setDialog({ kind: "info" });
    if (tr.requires_reason) return setDialog({ kind: "note", to, label: labelFor(to) });
    runTransition(to);
  };

  const primaryTo = primary?.startsWith("to:") ? primary.slice(3) : null;
  const primaryTransition = primaryTo ? transitions.find((tr) => tr.to_status === primaryTo) ?? null : null;
  const mobile = "min-h-11 w-full sm:min-h-10 sm:w-auto";

  // ---- Primary button
  let primaryNode: ReactNode = null;
  if (primary === "agreement" && agreement) primaryNode = agreement;
  else if (primary === "resend" && resend) primaryNode = (
    <Button className={mobile} disabled={pending} onClick={runResend}>
      {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Mail className="size-4" aria-hidden />}
      {pending ? t("detail.resending") : t("detail.resend")}
    </Button>
  );
  else if (primary === "recordHire" && recordHire) primaryNode = (
    <ReportHireDialog orgSlug={orgSlug} referralId={referralId} hire={recordHire.hire} terms={recordHire.terms} partner={recordHire.partner} defaultCurrency={recordHire.defaultCurrency} />
  );
  else if (primary === "reportHire" && reportHire) primaryNode = reportHire.node;
  else if (primaryTransition) primaryNode = (
    <Button className={mobile} disabled={pending} onClick={() => activate(primaryTransition)}>
      {labelFor(primaryTransition.to_status)}
    </Button>
  );

  // ---- "More actions": neutral items first, then destructive ones after a separator.
  type Item = { key: string; label: string; icon?: LucideIcon; destructive?: boolean; onSelect?: () => void; href?: string };
  const items: Item[] = [];
  const rest = transitions.filter((tr) => tr !== primaryTransition);
  for (const tr of rest.filter((x) => !NEGATIVE.has(x.to_status))) {
    items.push({ key: tr.to_status, label: labelFor(tr.to_status), icon: tr.to_status === "info_requested" ? MessageCircleQuestion : ArrowRight, onSelect: () => activate(tr) });
  }
  if (resend && primary !== "resend") items.push({ key: "resend", label: t("detail.resend"), icon: Mail, onSelect: runResend });
  if (recordHire && primary !== "recordHire") items.push({ key: "recordHire", label: t("hire.trigger"), icon: Trophy, onSelect: () => setDialog({ kind: "recordHire" }) });
  if (reportHire && primary !== "reportHire") items.push({ key: "reportHire", label: t("hireReport.trigger"), icon: BadgeCheck, href: reportHire.href });
  if (pipelineHref) items.push({ key: "pipeline", label: tp("viewInPipeline"), icon: KanbanSquare, href: pipelineHref });
  if (claim) items.push({ key: "claim", label: t("claim.trigger"), icon: Flag, onSelect: () => setDialog({ kind: "claim" }) });
  for (const tr of rest.filter((x) => NEGATIVE.has(x.to_status))) {
    items.push({ key: tr.to_status, label: labelFor(tr.to_status), icon: X, destructive: true, onSelect: () => activate(tr) });
  }
  if (release) items.push({ key: "release", label: t("release.trigger"), icon: Unlock, destructive: true, onSelect: () => setDialog({ kind: "release" }) });
  const firstDestructive = items.findIndex((i) => i.destructive);

  return (
    <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
      {primaryNode}
      {items.length ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className={mobile} disabled={pending}>
              <MoreHorizontal className="size-4" aria-hidden />
              {t("detail.moreActions")}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-56">
            {items.map((i, n) => (
              <Fragment key={i.key}>
                {n === firstDestructive && n > 0 ? <DropdownMenuSeparator /> : null}
                {i.href ? (
                  <DropdownMenuItem asChild>
                    <Link href={i.href} scroll={false}>{i.icon ? <i.icon className="size-4" aria-hidden /> : null}{i.label}</Link>
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem variant={i.destructive ? "destructive" : "default"} onSelect={i.onSelect}>
                    {i.icon ? <i.icon className="size-4" aria-hidden /> : null}
                    {i.label}
                  </DropdownMenuItem>
                )}
              </Fragment>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
      {/* Not the primary: the dialog stays mounted (it opens itself from `?reportHire=1`), its trigger hidden. */}
      {reportHire && primary !== "reportHire" ? <div hidden>{reportHire.node}</div> : null}

      {/* Dialogs opened from the menu (or the primary button). */}
      <DeclineDialog
        open={dialog?.kind === "decline"}
        onOpenChange={close}
        count={1}
        claim={claim ?? null}
        orgSlug={orgSlug}
        onClaimFiled={() => router.refresh()}
        // Same action and reason chips as the review queue (reviewReferral validates the code).
        onConfirm={async (reasonCode, note) => {
          const r = await reviewReferral(orgSlug, { referralId, to: "declined", reasonCode, note, version });
          if (!r.ok) return toast.error(r.error), false;
          toast.success(r.message ?? t("actions.updated"));
          return true;
        }}
      />
      <DeclineDialog
        open={dialog?.kind === "close"}
        onOpenChange={close}
        count={1}
        copy={dialog?.kind === "close" ? { title: t("actions.confirmTitle", { label: dialog.label }), description: tp("closeDialog.description"), confirmLabel: dialog.label } : undefined}
        // transition_referral takes free text here: the chosen chip label (plus the note) is the reason.
        onConfirm={async (code, note) => {
          if (dialog?.kind !== "close") return false;
          const r = await transitionReferral(orgSlug, { referralId, to: dialog.to, reason: chipReasonText(code, t(`declineReasons.${code}`), note), version });
          if (!r.ok) return toast.error(r.error), false;
          toast.success(r.message ?? t("actions.updated"));
          return true;
        }}
      />
      <InfoDialog
        open={dialog?.kind === "info"}
        onOpenChange={close}
        onConfirm={async (note) => {
          const r = await reviewReferral(orgSlug, { referralId, to: "info_requested", note, version });
          if (!r.ok) return toast.error(r.error), false;
          toast.success(r.message ?? t("actions.updated"));
          return true;
        }}
      />
      {dialog?.kind === "note" ? (
        <ConfirmDialog
          open
          onOpenChange={close}
          title={t("actions.confirmTitle", { label: dialog.label })}
          description={t("actions.noteHint")}
          confirmLabel={dialog.label}
          reasonLabel={t("actions.reason")}
          reasonRequired
          onConfirm={(reason) => transitionReferral(orgSlug, { referralId, to: dialog.to, reason, version })}
        />
      ) : null}
      {withdraw ? (
        <WithdrawDialog
          orgSlug={orgSlug}
          referralId={referralId}
          version={version}
          partner={withdraw.partner}
          ownershipUntil={withdraw.ownershipUntil}
          canRelease={withdraw.canRelease}
          counts={withdraw.counts}
          open={dialog?.kind === "withdraw"}
          onOpenChange={close}
        />
      ) : null}
      {release ? (
        <ReleaseDialog orgSlug={orgSlug} referralId={referralId} partner={release.partner} ownershipUntil={release.ownershipUntil} open={dialog?.kind === "release"} onOpenChange={close} />
      ) : null}
      {claim ? (
        <Dialog open={dialog?.kind === "claim"} onOpenChange={close}>
          <DialogContent className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden rounded-3xl p-0 sm:max-w-lg">
            {dialog?.kind === "claim" ? (
              <ClaimForm orgSlug={orgSlug} ctx={claim} onCancel={() => setDialog(null)} onFiled={() => { setDialog(null); router.refresh(); }} />
            ) : null}
          </DialogContent>
        </Dialog>
      ) : null}
      {recordHire && primary !== "recordHire" ? (
        <ReportHireDialog
          orgSlug={orgSlug}
          referralId={referralId}
          hire={recordHire.hire}
          terms={recordHire.terms}
          partner={recordHire.partner}
          defaultCurrency={recordHire.defaultCurrency}
          open={dialog?.kind === "recordHire"}
          onOpenChange={close}
          trigger={null}
        />
      ) : null}
    </div>
  );
}

export function MessageForm({ orgSlug, referralId }: { orgSlug: string; referralId: string }) {
  const t = useT("referrals");
  const [state, action] = useActionState(sendReferralMessage.bind(null, orgSlug, referralId), null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);
  return (
    <ActionForm ref={formRef} action={action} className="grid gap-2">
      <label htmlFor="body" className="sr-only">{t("message.label")}</label>
      <Textarea id="body" name="body" rows={3} placeholder={t("message.placeholder")} required />
      {state && !state.ok ? <FormMessage state={state} /> : null}
      <SubmitButton variant="secondary" className="justify-self-end" pendingLabel={t("message.sending")}>{t("message.send")}</SubmitButton>
    </ActionForm>
  );
}

export function GrantDownload({ orgSlug, grant }: { orgSlug: string; grant: { id: string; file_name: string; status: string; revoked_at: string | null } }) {
  const t = useT("referrals");
  const [pending, start] = useTransition();
  const unavailable = grant.revoked_at ? t("grant.revoked") : grant.status === "pending_copy" ? t("grant.preparing") : grant.status === "failed" ? t("grant.unavailable") : null;
  return (
    <li className="flex items-center gap-3 rounded-2xl border border-border p-3">
      <span className="grid size-9 place-items-center rounded-xl bg-muted" aria-hidden><FileText className="size-4" /></span>
      <span className="flex-1 truncate text-sm font-medium">{grant.file_name}</span>
      {unavailable ? (
        <span className="text-xs text-muted-foreground">{unavailable}</span>
      ) : (
        <Button variant="ghost" size="icon-sm" aria-label={t("grant.download", { name: grant.file_name })} disabled={pending}
          onClick={() => start(async () => { const r = await getReferralDocumentUrl(orgSlug, grant.id); if (r.ok && r.data) window.location.assign(r.data.url); else if (!r.ok) toast.error(r.error); })}>
          <Download className="size-4" />
        </Button>
      )}
    </li>
  );
}
