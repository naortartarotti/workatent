"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BadgeCheck, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FormField } from "@/components/shared/form-field";
import { useT } from "@/i18n/client";
import { markReferralHired, reportReferralHire } from "../actions";

/** 44px tall below `sm`, unchanged on desktop. */
const BTN = "min-h-11 sm:min-h-10";

type Controlled = { open?: boolean; onOpenChange?: (open: boolean) => void; trigger?: boolean };

function useControlled({ open, onOpenChange }: Controlled) {
  const [own, setOwn] = useState(false);
  return [open ?? own, (o: boolean) => (onOpenChange ? onOpenChange(o) : setOwn(o))] as const;
}

/**
 * referral-fee-pivot BR-5: the hiring side marks the referral hired (start date, optional note). No placement,
 * no fee computation: the referral fee frozen at submit is paid directly between the two recruiters.
 */
export function MarkHiredDialog({ orgSlug, referralId, version, partner, ...ctl }: { orgSlug: string; referralId: string; version: number; partner: string } & Controlled) {
  const t = useT("referrals");
  const router = useRouter();
  const [open, setOpen] = useControlled(ctl);
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [error, setError] = useState<string | null>(null);

  const onSubmit = (fd: FormData) =>
    start(async () => {
      setErrors({});
      setError(null);
      const r = await markReferralHired(orgSlug, {
        referralId,
        version,
        startDate: String(fd.get("startDate") ?? ""),
        note: String(fd.get("note") ?? "") || undefined,
      });
      if (!r.ok) {
        if (r.fieldErrors) setErrors(r.fieldErrors);
        else setError(r.error);
        return;
      }
      toast.success(r.message ?? t("actions.updated"));
      setOpen(false);
      router.refresh();
    });

  return (
    <Dialog open={open} onOpenChange={(o) => !pending && setOpen(o)}>
      {ctl.trigger !== false ? (
        <DialogTrigger asChild>
          <Button className="min-h-11 w-full sm:min-h-10 sm:w-auto">
            <Trophy className="size-4" aria-hidden /> {t("markHired.trigger")}
          </Button>
        </DialogTrigger>
      ) : null}
      <DialogContent className="rounded-3xl sm:max-w-md">
        <form action={onSubmit} className="grid gap-5">
          <DialogHeader>
            <DialogTitle>{t("markHired.title")}</DialogTitle>
            <DialogDescription>{t("markHired.description", { partner })}</DialogDescription>
          </DialogHeader>
          <FormField id="hired-start" label={t("markHired.startDate")} error={errors.startDate}>
            <Input id="hired-start" name="startDate" type="date" required />
          </FormField>
          <FormField id="hired-note" label={t("markHired.note")} hint={t("markHired.noteHint")} error={errors.note}>
            <Textarea id="hired-note" name="note" rows={3} maxLength={2000} />
          </FormField>
          {error ? <p role="alert" className="text-sm font-medium text-danger">{error}</p> : null}
          <DialogFooter>
            <Button type="button" variant="ghost" className={BTN} disabled={pending} onClick={() => setOpen(false)}>
              {t("markHired.cancel")}
            </Button>
            <Button type="submit" className={BTN} disabled={pending}>
              {pending ? t("markHired.saving") : t("markHired.submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/**
 * referral-fee-pivot BR-5: the sourcing side reports a hire the job owner hasn't marked (a note and an optional
 * date). Once per referral; the job owner is notified. No admin queue, no deadlines.
 */
export function ReportHireDialog({ orgSlug, referralId, partner, ...ctl }: { orgSlug: string; referralId: string; partner: string } & Controlled) {
  const t = useT("referrals");
  const router = useRouter();
  const [open, setOpen] = useControlled(ctl);
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [error, setError] = useState<string | null>(null);

  const onSubmit = (fd: FormData) =>
    start(async () => {
      setErrors({});
      setError(null);
      const r = await reportReferralHire(orgSlug, { referralId, note: String(fd.get("note") ?? ""), hireDate: String(fd.get("hireDate") ?? "") });
      if (!r.ok) {
        if (r.fieldErrors) setErrors(r.fieldErrors);
        else setError(r.error);
        return;
      }
      toast.success(r.message ?? t("actions.updated"));
      setOpen(false);
      router.refresh();
    });

  return (
    <Dialog open={open} onOpenChange={(o) => !pending && setOpen(o)}>
      {ctl.trigger !== false ? (
        <DialogTrigger asChild>
          <Button className="min-h-11 w-full sm:min-h-10 sm:w-auto">
            <BadgeCheck className="size-4" aria-hidden /> {t("reportHire.trigger")}
          </Button>
        </DialogTrigger>
      ) : null}
      <DialogContent className="rounded-3xl sm:max-w-md">
        <form action={onSubmit} className="grid gap-5">
          <DialogHeader>
            <DialogTitle>{t("reportHire.title")}</DialogTitle>
            <DialogDescription>{t("reportHire.description", { partner })}</DialogDescription>
          </DialogHeader>
          <FormField id="report-note" label={t("reportHire.note")} hint={t("reportHire.noteHint")} error={errors.note} required>
            <Textarea id="report-note" name="note" rows={4} maxLength={2000} required />
          </FormField>
          <FormField id="report-date" label={t("reportHire.date")} error={errors.hireDate}>
            <Input id="report-date" name="hireDate" type="date" />
          </FormField>
          {error ? <p role="alert" className="text-sm font-medium text-danger">{error}</p> : null}
          <DialogFooter>
            <Button type="button" variant="ghost" className={BTN} disabled={pending} onClick={() => setOpen(false)}>
              {t("markHired.cancel")}
            </Button>
            <Button type="submit" className={BTN} disabled={pending}>
              {pending ? t("reportHire.sending") : t("reportHire.submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
