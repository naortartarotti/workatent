"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FormField } from "@/components/shared/form-field";
import { CharCount } from "@/components/shared/char-count";
import { useT } from "@/i18n/client";
import { hideRatingComment } from "../actions";
import { hideCommentSchema } from "../schemas";

/** BR-9: platform admin hides a rating comment with a required reason. Stars are untouched. */
export function HideCommentDialog({ ratingId, rateeName }: { ratingId: string; rateeName: string }) {
  const t = useT("ratings");
  const router = useRouter();
  const uid = useId();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const id = `${uid}-reason`;

  const submit = () => {
    if (!hideCommentSchema.safeParse({ ratingId, reason }).success) return setError(t("admin.reasonRequired"));
    setError(null);
    start(async () => {
      const r = await hideRatingComment({ ratingId, reason: reason.trim() });
      if (!r.ok) {
        if (r.fieldErrors?.reason) return setError(r.fieldErrors.reason[0] ?? t("admin.reasonRequired"));
        toast.error(r.error);
        return;
      }
      toast.success(r.message ?? t("messages.commentHidden"));
      setOpen(false);
      setReason("");
      router.refresh();
    });
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setError(null); }}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm" className="min-h-11 sm:min-h-9">
          <EyeOff className="size-4" aria-hidden /> {t("admin.hide")}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form
          className="grid gap-4"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <DialogHeader>
            <DialogTitle>{t("admin.hideTitle")}</DialogTitle>
            <DialogDescription>{t("admin.hideDescription", { org: rateeName })}</DialogDescription>
          </DialogHeader>
          <FormField id={id} label={t("admin.reason")} required hint={t("admin.reasonHint")} error={error ?? undefined}>
            <Textarea id={id} rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} aria-required aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : `${id}-hint`} />
            <CharCount count={reason.length} max={500} />
          </FormField>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={pending}>{t("panel.cancel")}</Button>
            <Button type="submit" variant="destructive" disabled={pending} aria-busy={pending || undefined}>{pending ? t("admin.hiding") : t("admin.hide")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
