"use client";

import { ActionForm } from "@/components/shared/action-form";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, ExternalLink, MoreHorizontal, Receipt } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { ActionResult } from "@/lib/actions/result";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FormField } from "@/components/shared/form-field";
import { FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { NativeSelect } from "@/components/shared/native-select";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EVIDENCE_KIND } from "@/lib/labels";
import { useGlobalT, useT } from "@/i18n/client";
import { openDispute, recordEvidence, recordInvoice, reviewEvidence } from "../actions";

type FormProps = { orgSlug: string; placementId: string; currency: string; onDone: () => void };

/** Today in the user's time zone, as the `YYYY-MM-DD` a date input expects (forms mount on open, client-only). */
function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * Dialog whose form remounts on every open, so action state and idempotency keys never leak between submissions.
 * With `trigger`, it renders that button; without, it's opened from code (`open` / `onOpenChange`).
 */
function FinanceDialog({ trigger, title, description, open: openProp, onOpenChange, children }: { trigger?: React.ReactNode; title: string; description: string; open?: boolean; onOpenChange?: (open: boolean) => void; children: (onDone: () => void) => React.ReactNode }) {
  const [inner, setInner] = useState(false);
  const open = openProp ?? inner;
  const setOpen = (o: boolean) => {
    setInner(o);
    onOpenChange?.(o);
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
      <DialogContent className="rounded-3xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {open ? children(() => setOpen(false)) : null}
      </DialogContent>
    </Dialog>
  );
}

function useCloseOnSuccess(state: ActionResult | null, onDone: () => void) {
  const t = useT("commissions");
  useEffect(() => {
    if (state?.ok) {
      toast.success(state.message ?? t("forms.recorded"));
      onDone();
    }
  }, [state, onDone, t]);
}

function InvoiceForm({ orgSlug, placementId, currency, onDone, defaultAmount }: FormProps & { defaultAmount: string }) {
  const [state, action] = useActionState(recordInvoice.bind(null, orgSlug), null);
  const fe = state && !state.ok ? state.fieldErrors : undefined;
  const t = useT("commissions");
  useCloseOnSuccess(state, onDone);
  return (
    <ActionForm action={action} className="grid gap-4">
      <input type="hidden" name="placementId" value={placementId} />
      <input type="hidden" name="currency" value={currency} />
      <FormField id="number" label={t("forms.invoiceNumber")} error={fe?.number}><Input id="number" name="number" required /></FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField id="amount" label={t("forms.feeBeforeTax")} error={fe?.amount}><Input id="amount" name="amount" inputMode="decimal" defaultValue={defaultAmount} required /></FormField>
        <FormField id="tax" label={t("forms.salesTax")}><Input id="tax" name="tax" inputMode="decimal" placeholder="0.00" /></FormField>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <FormField id="issuedOn" label={t("forms.issued")} error={fe?.issuedOn}><Input id="issuedOn" name="issuedOn" type="date" defaultValue={today()} required /></FormField>
        <FormField id="dueOn" label={t("forms.due")}><Input id="dueOn" name="dueOn" type="date" /></FormField>
      </div>
      {state && !state.ok ? <FormMessage state={state} /> : null}
      <SubmitButton>{t("forms.recordInvoice")}</SubmitButton>
    </ActionForm>
  );
}

type Controlled = { open: boolean; onOpenChange: (open: boolean) => void };

function InvoiceDialog({ defaultAmount, open, onOpenChange, ...props }: Omit<FormProps, "onDone"> & Controlled & { defaultAmount: string }) {
  const t = useT("commissions");
  return (
    <FinanceDialog open={open} onOpenChange={onOpenChange} title={t("forms.recordClientInvoice")} description={t("forms.invoiceDescription", { currency: props.currency })}>
      {(onDone) => <InvoiceForm {...props} defaultAmount={defaultAmount} onDone={onDone} />}
    </FinanceDialog>
  );
}

type EvidenceKind = keyof typeof EVIDENCE_KIND;

function EvidenceForm({ orgSlug, placementId, currency, onDone, kinds, amounts }: FormProps & { kinds: EvidenceKind[]; amounts: Partial<Record<EvidenceKind, string>> }) {
  const [state, action] = useActionState(recordEvidence.bind(null, orgSlug), null);
  const fe = state && !state.ok ? state.fieldErrors : undefined;
  const [key] = useState(() => crypto.randomUUID());
  // The amount follows the chosen type's known figure (invoice / outstanding share) until the user edits it.
  const [amount, setAmount] = useState(amounts[kinds[0]] ?? "");
  const [edited, setEdited] = useState(false);
  const t = useT("commissions");
  const tg = useGlobalT();
  useCloseOnSuccess(state, onDone);
  return (
    <ActionForm action={action} className="grid gap-4">
      <input type="hidden" name="placementId" value={placementId} />
      <input type="hidden" name="currency" value={currency} />
      <input type="hidden" name="idempotencyKey" value={key} />
      <FormField id="kind" label={t("forms.type")}>
        <NativeSelect id="kind" name="kind" onChange={(e) => { if (!edited) setAmount(amounts[e.target.value as EvidenceKind] ?? ""); }}>{kinds.map((k) => <option key={k} value={k}>{tg(`labels.evidenceKind.${k}`)}</option>)}</NativeSelect>
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField id="amount" label={t("forms.amount", { currency })} error={fe?.amount}><Input id="amount" name="amount" inputMode="decimal" value={amount} onChange={(e) => { setAmount(e.target.value); setEdited(true); }} required /></FormField>
        <FormField id="processingFee" label={t("forms.processingFees")} hint={t("forms.processingFeesHint")}><Input id="processingFee" name="processingFee" inputMode="decimal" placeholder="0.00" /></FormField>
      </div>
      <FormField id="occurredOn" label={t("forms.occurredOn")} error={fe?.occurredOn}><Input id="occurredOn" name="occurredOn" type="date" defaultValue={today()} required /></FormField>
      <FormField id="reference" label={t("forms.reference")} error={fe?.reference}><Input id="reference" name="reference" required /></FormField>
      <FormField id="notes" label={t("forms.notes")}><Textarea id="notes" name="notes" rows={2} /></FormField>
      {state && !state.ok ? <FormMessage state={state} /> : null}
      <SubmitButton>{t("forms.recordEvidence")}</SubmitButton>
    </ActionForm>
  );
}

function EvidenceDialog({ label, kinds, amounts, open, onOpenChange, ...props }: Omit<FormProps, "onDone"> & Controlled & { kinds: EvidenceKind[]; amounts: Partial<Record<EvidenceKind, string>>; label: string }) {
  const t = useT("commissions");
  return (
    <FinanceDialog open={open} onOpenChange={onOpenChange} title={label} description={t("forms.evidenceDescription")}>
      {(onDone) => <EvidenceForm {...props} kinds={kinds} amounts={amounts} onDone={onDone} />}
    </FinanceDialog>
  );
}

/** What the placement page's one primary button does for this viewer (AC-5); the rest goes to "More actions". */
export type PlacementPrimary = "invoice" | "payment" | "payout" | null;

/**
 * Placement actions bar: one primary (driven by status, decided on the server), everything else in a menu with
 * Open dispute last. Which actions exist is unchanged; this only lays them out.
 */
export function PlacementActions({
  orgSlug,
  placementId,
  currency,
  primary,
  invoice,
  payment,
  payout,
  dispute,
  referralHref,
}: {
  orgSlug: string;
  placementId: string;
  currency: string;
  primary: PlacementPrimary;
  /** Record client invoice: prefilled fee before tax. */
  invoice: { defaultAmount: string } | null;
  /** Record client payment / refund: prefilled with what the invoices still leave unpaid. */
  payment: { amount: string } | null;
  /** Record payout / remittance: prefilled with each party's outstanding share. */
  payout: { sourcing: string; platform: string } | null;
  dispute: boolean;
  referralHref: string | null;
}) {
  const t = useT("commissions");
  const [dialog, setDialog] = useState<"invoice" | "payment" | "payout" | "dispute" | null>(null);
  const onOpenChange = (kind: NonNullable<typeof dialog>) => (o: boolean) => setDialog(o ? kind : null);
  const labels = { invoice: t("forms.recordClientInvoice"), payment: t("detail.recordClientPayment"), payout: t("detail.recordPayout") } as const;
  const available = { invoice: !!invoice, payment: !!payment, payout: !!payout };
  const shownPrimary = primary && available[primary] ? primary : null;
  const others = (["invoice", "payment", "payout"] as const).filter((k) => available[k] && k !== shownPrimary);
  const mobile = "min-h-11 w-full sm:min-h-10 sm:w-auto";
  const hasMenu = others.length > 0 || dispute || !!referralHref;
  return (
    <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
      {shownPrimary ? <Button className={mobile} onClick={() => setDialog(shownPrimary)}>{labels[shownPrimary]}</Button> : null}
      {hasMenu ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className={mobile}>
              <MoreHorizontal className="size-4" aria-hidden />
              {t("detail.moreActions")}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-56">
            {others.map((k) => (
              <DropdownMenuItem key={k} onSelect={() => setDialog(k)}>
                <Receipt className="size-4" aria-hidden />
                {labels[k]}
              </DropdownMenuItem>
            ))}
            {referralHref ? (
              <DropdownMenuItem asChild>
                <Link href={referralHref}><ExternalLink className="size-4" aria-hidden />{t("detail.openReferral")}</Link>
              </DropdownMenuItem>
            ) : null}
            {dispute ? (
              <>
                {others.length || referralHref ? <DropdownMenuSeparator /> : null}
                <DropdownMenuItem variant="destructive" onSelect={() => setDialog("dispute")}>
                  <AlertTriangle className="size-4" aria-hidden />
                  {t("forms.openDispute")}
                </DropdownMenuItem>
              </>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
      {invoice ? <InvoiceDialog orgSlug={orgSlug} placementId={placementId} currency={currency} defaultAmount={invoice.defaultAmount} open={dialog === "invoice"} onOpenChange={onOpenChange("invoice")} /> : null}
      {payment ? (
        <EvidenceDialog orgSlug={orgSlug} placementId={placementId} currency={currency} kinds={["client_payment", "client_refund"]} amounts={{ client_payment: payment.amount }} label={labels.payment} open={dialog === "payment"} onOpenChange={onOpenChange("payment")} />
      ) : null}
      {payout ? (
        <EvidenceDialog orgSlug={orgSlug} placementId={placementId} currency={currency} kinds={["sourcing_payout", "platform_remittance"]} amounts={{ sourcing_payout: payout.sourcing, platform_remittance: payout.platform }} label={labels.payout} open={dialog === "payout"} onOpenChange={onOpenChange("payout")} />
      ) : null}
      {dispute ? (
        <ConfirmDialog
          open={dialog === "dispute"}
          onOpenChange={onOpenChange("dispute")}
          title={t("forms.disputeTitle")}
          description={t("forms.disputeDescription")}
          confirmLabel={t("forms.openDispute")}
          destructive
          reasonLabel={t("forms.disputeReason")}
          reasonRequired
          onConfirm={(reason) => openDispute(orgSlug, { placementId, reason })}
        />
      ) : null}
    </div>
  );
}

export function ReviewEvidenceButtons({ evidenceId, orgSlug, placementId }: { evidenceId: string; orgSlug?: string; placementId?: string }) {
  const t = useT("commissions");
  return (
    <div className="flex gap-2">
      <ConfirmDialog
        trigger={<Button size="sm">{t("forms.verify")}</Button>}
        title={t("forms.verifyTitle")}
        description={t("forms.verifyDescription")}
        confirmLabel={t("forms.verify")}
        reasonLabel={t("forms.verifyNote")}
        onConfirm={(note) => reviewEvidence({ evidenceId, approve: true, note, orgSlug, placementId })}
      />
      <ConfirmDialog
        trigger={<Button size="sm" variant="outline">{t("forms.reject")}</Button>}
        title={t("forms.rejectTitle")}
        description={t("forms.rejectDescription")}
        confirmLabel={t("forms.reject")}
        destructive
        reasonLabel={t("forms.reason")}
        reasonRequired
        onConfirm={(note) => reviewEvidence({ evidenceId, approve: false, note, orgSlug, placementId })}
      />
    </div>
  );
}
