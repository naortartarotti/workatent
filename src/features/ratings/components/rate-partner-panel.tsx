"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { EyeOff, Lock, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Panel } from "@/components/shared/card";
import { SectionTitle } from "@/components/shared/page-header";
import { CharCount } from "@/components/shared/char-count";
import { CHOICE } from "@/components/shared/tones";
import { useFormatter, useT } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { ratePartner } from "../actions";
import { PAYMENT_TAGS, RATING_COMMENT_MAX, ratePartnerSchema, tagsFor, type RatingTag } from "../schemas";
import type { ReferralRatings } from "../queries";
import { StarDisplay, StarInput } from "./stars";

const BTN = "h-auto min-h-11 w-full whitespace-normal sm:min-h-10 sm:w-auto";
const isPayment = (t: RatingTag) => (PAYMENT_TAGS as readonly string[]).includes(t);

function TagList({ tags }: { tags: RatingTag[] }) {
  const t = useT("ratings");
  if (!tags.length) return null;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {tags.map((tag) => (
        <li key={tag} className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">{t(`tags.${tag}`)}</li>
      ))}
    </ul>
  );
}

/**
 * BR-3/BR-4/BR-5 on a referral: rate the counterpart org, see and edit your own rating while the
 * hired-referral window is open, and the counterpart's rating once revealed. Renders nothing when
 * the referral isn't rateable (BR-2). `partnerName` is optional (the RPC returns only the org id).
 */
export function RatePartnerPanel({ orgSlug, ratings, partnerName }: { orgSlug: string; ratings: ReferralRatings | null; partnerName?: string }) {
  const t = useT("ratings");
  const f = useFormatter();
  const router = useRouter();
  const uid = useId();
  const own = ratings?.own ?? null;
  const [editing, setEditing] = useState(false);
  const [stars, setStars] = useState(own?.stars ?? 0);
  const [tags, setTags] = useState<RatingTag[]>(own?.tags ?? []);
  const [comment, setComment] = useState(own?.comment ?? "");
  const [errors, setErrors] = useState<{ stars?: string; tags?: string; comment?: string }>({});
  const [pending, start] = useTransition();

  if (!ratings || !ratings.rateable) return null;

  const options = tagsFor(ratings.direction);
  const showForm = (!own && ratings.can_rate) || (own?.editable && editing);

  const toggle = (tag: RatingTag) =>
    setTags((cur) => {
      if (cur.includes(tag)) return cur.filter((x) => x !== tag);
      // At most one payment tag: picking another payment tag replaces the previous one.
      return [...cur.filter((x) => !(isPayment(tag) && isPayment(x))), tag];
    });

  const reset = () => {
    setStars(own?.stars ?? 0);
    setTags(own?.tags ?? []);
    setComment(own?.comment ?? "");
    setErrors({});
    setEditing(false);
  };

  const submit = () => {
    const parsed = ratePartnerSchema.safeParse({ referralId: ratings.referral_id, stars, tags, comment: comment.trim() || null });
    if (!parsed.success) {
      const fe = parsed.error.flatten().fieldErrors;
      setErrors({ stars: fe.stars ? t("stars.required") : undefined, tags: fe.tags ? t("panel.paymentHint") : undefined, comment: fe.comment ? t("errors.invalid_rating") : undefined });
      return;
    }
    setErrors({});
    start(async () => {
      const r = await ratePartner(orgSlug, { referralId: ratings.referral_id, stars, tags, comment: comment.trim() || null });
      if (!r.ok) {
        if (r.fieldErrors?.stars) return setErrors({ stars: r.fieldErrors.stars[0] });
        if (r.fieldErrors?.comment) return setErrors({ comment: r.fieldErrors.comment[0] });
        if (r.code === "invalid_rating_tags") return setErrors({ tags: r.error });
        toast.error(r.error);
        return;
      }
      if (r.message) toast.success(r.message);
      setEditing(false);
      router.refresh();
    });
  };

  const starsLabelId = `${uid}-stars-label`;
  const tagsLabelId = `${uid}-tags-label`;
  const commentId = `${uid}-comment`;
  const counterpart = ratings.counterpart;

  return (
    <Panel id="rate-partner" className="grid scroll-mt-28 gap-5">
      <SectionTitle>{showForm || !own ? (partnerName ? t("panel.titleNamed", { partner: partnerName }) : t("panel.title")) : t("own.title")}</SectionTitle>

      {showForm ? (
        <form
          className="grid gap-5"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <p className="text-sm text-pretty text-muted-foreground">{t("panel.description")}</p>
          <div className="grid gap-1.5">
            <p id={starsLabelId} className="text-sm font-medium">
              {t("panel.starsLabel")}
              <span className="text-danger" aria-hidden> *</span>
            </p>
            <StarInput value={stars} onChange={(v) => { setStars(v); setErrors((e) => ({ ...e, stars: undefined })); }} labelledBy={starsLabelId} describedBy={errors.stars ? `${uid}-stars-error` : undefined} invalid={Boolean(errors.stars)} disabled={pending} />
            {errors.stars ? <p id={`${uid}-stars-error`} role="alert" className="text-xs font-medium text-danger">{errors.stars}</p> : null}
          </div>

          <fieldset className="grid gap-2" aria-describedby={`${uid}-tags-hint`}>
            <legend id={tagsLabelId} className="mb-1.5 text-sm font-medium">{t("panel.tagsLabel")}</legend>
            <div className="flex flex-wrap gap-2">
              {options.map((tag) => {
                const on = tags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={on}
                    disabled={pending}
                    onClick={() => toggle(tag)}
                    className={cn("min-h-11 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:min-h-9", on ? CHOICE.selected : CHOICE.idle)}
                  >
                    {t(`tags.${tag}`)}
                  </button>
                );
              })}
            </div>
            {errors.tags ? (
              <p id={`${uid}-tags-hint`} role="alert" className="text-xs font-medium text-danger">{errors.tags}</p>
            ) : options.some(isPayment) ? (
              <p id={`${uid}-tags-hint`} className="text-xs text-muted-foreground">{t("panel.paymentHint")}</p>
            ) : null}
          </fieldset>

          <div className="grid gap-1.5">
            <label htmlFor={commentId} className="text-sm font-medium">{t("panel.commentLabel")}</label>
            <Textarea id={commentId} rows={3} maxLength={RATING_COMMENT_MAX} value={comment} disabled={pending} onChange={(e) => setComment(e.target.value)} aria-invalid={errors.comment ? true : undefined} aria-describedby={errors.comment ? `${commentId}-error` : `${commentId}-hint`} />
            <CharCount count={comment.length} max={RATING_COMMENT_MAX} />
            {errors.comment ? (
              <p id={`${commentId}-error`} role="alert" className="text-xs font-medium text-danger">{errors.comment}</p>
            ) : (
              <p id={`${commentId}-hint`} className="text-xs text-muted-foreground">{t("panel.commentHint")}</p>
            )}
          </div>

          {!own ? <p className="flex items-start gap-2 text-xs text-muted-foreground"><Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden />{t("panel.finalNote")}</p> : null}

          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            {own ? <Button type="button" variant="ghost" className={BTN} disabled={pending} onClick={reset}>{t("panel.cancel")}</Button> : null}
            <Button type="submit" className={BTN} disabled={pending} aria-busy={pending || undefined}>
              {pending ? t("panel.submitting") : own ? t("panel.save") : t("panel.submit")}
            </Button>
          </div>
        </form>
      ) : own ? (
        <div className="grid gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <StarDisplay value={own.stars} size="md" />
            {own.editable ? (
              <Button type="button" variant="outline" size="sm" className="min-h-11 sm:min-h-9" onClick={() => setEditing(true)}>
                <Pencil className="size-4" aria-hidden /> {t("panel.edit")}
              </Button>
            ) : null}
          </div>
          <TagList tags={own.tags} />
          {own.comment_hidden ? (
            <p className="flex items-start gap-2 text-sm text-muted-foreground"><EyeOff className="mt-0.5 size-4 shrink-0" aria-hidden />{t("counterpart.commentHidden")}</p>
          ) : own.comment ? (
            <p className="text-sm text-pretty break-words whitespace-pre-line">{own.comment}</p>
          ) : null}
          <p className="text-xs text-muted-foreground">
            {own.editable && own.editable_until ? t("own.editableUntil", { date: f.date(own.editable_until) }) : t("own.final")}
          </p>
        </div>
      ) : null}

      <div className="grid gap-2 border-t border-border/60 pt-4">
        <h3 className="text-sm font-semibold">{t("counterpart.title")}</h3>
        {!counterpart ? (
          <p className="text-sm text-muted-foreground">{t("counterpart.none")}</p>
        ) : counterpart.state === "hidden" ? (
          <p className="flex items-start gap-2 text-sm text-muted-foreground"><EyeOff className="mt-0.5 size-4 shrink-0" aria-hidden />{t("counterpart.hidden", { date: f.date(counterpart.reveal_at) })}</p>
        ) : (
          <div className="grid gap-2">
            <StarDisplay value={counterpart.stars} />
            <TagList tags={counterpart.tags} />
            {counterpart.comment_hidden ? (
              <p className="flex items-start gap-2 text-sm text-muted-foreground"><EyeOff className="mt-0.5 size-4 shrink-0" aria-hidden />{t("counterpart.commentHidden")}</p>
            ) : counterpart.comment ? (
              <p className="text-sm text-pretty break-words whitespace-pre-line">{counterpart.comment}</p>
            ) : null}
            <p className="text-xs text-muted-foreground">{f.date(counterpart.updated_at ?? counterpart.created_at)}</p>
          </div>
        )}
      </div>
    </Panel>
  );
}
