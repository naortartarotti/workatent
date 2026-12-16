"use client";

import { useCallback, useEffect, useState, useTransition, type ReactNode } from "react";
import { CircleAlert, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useFormatter, useT } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { loadOrgReputation, loadOrgReviews } from "../actions";
import type { OrgReputation, OrgReview } from "../queries";
import type { RatingTag } from "../schemas";
import { StarDisplay } from "./stars";

function Signal({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="grid gap-0.5 rounded-2xl border border-border/60 p-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm font-semibold text-pretty">{value}</dd>
      {hint ? <dd className="text-xs text-muted-foreground">{hint}</dd> : null}
    </div>
  );
}

function PanelSkeleton() {
  const t = useT("ratings");
  return (
    <div className="grid gap-4" aria-busy>
      <span className="sr-only">{t("reputation.loading")}</span>
      <Skeleton className="h-10 w-40" />
      <Skeleton className="h-6 w-full" />
      <div className="grid gap-2 sm:grid-cols-2">
        <Skeleton className="h-16" />
        <Skeleton className="h-16" />
        <Skeleton className="h-16" />
        <Skeleton className="h-16" />
      </div>
      <Skeleton className="h-24" />
    </div>
  );
}

/**
 * Full org reputation (BR-6/BR-7/BR-8): average + count, tag frequencies, payment and response signals,
 * hires, and revealed comments with no author ("A partner"), paginated. Loads through Server Actions,
 * so it works inside a sheet opened from any card. Pass `initial` to skip the first fetch.
 */
export function ReputationPanel({ orgSlug, orgId, initial }: { orgSlug: string; orgId: string; initial?: OrgReputation }) {
  const t = useT("ratings");
  const f = useFormatter();
  const [rep, setRep] = useState<OrgReputation | null>(initial ?? null);
  const [failed, setFailed] = useState(false);
  const [reviews, setReviews] = useState<OrgReview[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [reviewsFailed, setReviewsFailed] = useState(false);
  const [loadingMore, startMore] = useTransition();

  const load = useCallback(async () => {
    setFailed(false);
    setReviewsFailed(false);
    const [r, rv] = await Promise.all([initial ? Promise.resolve(null) : loadOrgReputation(orgSlug, { orgId }), loadOrgReviews(orgSlug, { orgId, page: 1 })]);
    if (r) {
      if (r.ok && r.data) setRep(r.data);
      else setFailed(true);
    }
    if (rv.ok && rv.data) {
      setReviews(rv.data.reviews);
      setTotal(rv.data.total);
      setPage(1);
    } else setReviewsFailed(true);
  }, [initial, orgId, orgSlug]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount; the setters run after the awaits.
    void load();
  }, [load]);

  const more = () =>
    startMore(async () => {
      const rv = await loadOrgReviews(orgSlug, { orgId, page: page + 1 });
      if (rv.ok && rv.data) {
        setReviews((cur) => [...(cur ?? []), ...rv.data!.reviews]);
        setTotal(rv.data.total);
        setPage(rv.data.page);
      } else setReviewsFailed(true);
    });

  if (failed) {
    return (
      <div className="grid justify-items-start gap-3" role="alert">
        <p className="flex items-start gap-2 text-sm text-danger"><CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />{t("reputation.error")}</p>
        <Button type="button" variant="outline" size="sm" onClick={() => void load()}>{t("reputation.retry")}</Button>
      </div>
    );
  }
  if (!rep) return <PanelSkeleton />;

  const pct = (rate: number) => f.percent(Math.round(rate * 10_000));
  const tagEntries = (Object.entries(rep.tag_counts) as [RatingTag, number][]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  const days = rep.median_first_response_business_days;

  return (
    <div className="grid gap-6">
      <section className="grid gap-1">
        {rep.avg_stars !== null ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-3xl font-semibold tabular-nums" aria-hidden>{f.number(Math.round(rep.avg_stars * 10) / 10)}</span>
            <StarDisplay value={rep.avg_stars} size="md" />
          </div>
        ) : (
          <p className="inline-flex items-center gap-2 text-base font-semibold"><Star className="size-4 text-muted-foreground" aria-hidden />{t("badge.new")}</p>
        )}
        <p className="text-sm text-muted-foreground">
          {t("reputation.ratingsCount", { count: rep.rating_count })}
          {rep.avg_stars === null && rep.rating_count > 0 ? ` · ${t("reputation.averageFromThree")}` : null}
        </p>
      </section>

      <section className="grid gap-2">
        <h3 className="text-sm font-semibold">{t("reputation.tagsTitle")}</h3>
        {tagEntries.length ? (
          <ul className="flex flex-wrap gap-1.5">
            {tagEntries.map(([tag, n]) => (
              <li key={tag} className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-medium">
                {t(`tags.${tag}`)}
                <span className="text-muted-foreground tabular-nums">{f.number(n)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">{t("reputation.noTags")}</p>
        )}
      </section>

      <section className="grid gap-2">
        <h3 className="text-sm font-semibold">{t("reputation.signalsTitle")}</h3>
        <dl className="grid gap-2 sm:grid-cols-2">
          <Signal
            label={t("reputation.paidAsAgreed")}
            value={rep.paid_as_agreed_rate !== null ? pct(rep.paid_as_agreed_rate) : t("reputation.noData")}
            hint={rep.paid_as_agreed_rate !== null ? t("reputation.paidAsAgreedValue", { rate: pct(rep.paid_as_agreed_rate), count: rep.paid_rated_count }) : undefined}
          />
          <Signal label={t("reputation.firstResponse")} value={days !== null ? t("reputation.businessDays", { count: Math.round(days * 10) / 10 }) : t("reputation.noData")} />
          <Signal
            label={t("reputation.answered")}
            value={rep.answered_rate !== null ? pct(rep.answered_rate) : t("reputation.noData")}
            hint={rep.answered_rate !== null ? t("reputation.answeredValue", { rate: pct(rep.answered_rate), count: rep.received_referrals }) : undefined}
          />
          <Signal label={t("reputation.hires")} value={f.number(rep.hires_count)} hint={rep.hires_count ? t("reputation.hiresValue", { hiring: rep.hires_as_hiring, sourcing: rep.hires_as_sourcing }) : undefined} />
        </dl>
        <p className="text-xs text-muted-foreground">{t("reputation.signalsWindow")}</p>
      </section>

      <section className="grid gap-3">
        <h3 className="text-sm font-semibold">{t("reputation.reviewsTitle")}</h3>
        {reviewsFailed && !reviews ? (
          <p role="alert" className="flex items-start gap-2 text-sm text-danger"><CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />{t("reputation.error")}</p>
        ) : !reviews ? (
          <Skeleton className="h-20" />
        ) : reviews.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("reputation.reviewsEmpty")}</p>
        ) : (
          <>
            <ul className="grid gap-3">
              {reviews.map((r, i) => (
                <li key={`${r.created_at}-${i}`} className="grid gap-2 rounded-2xl border border-border/60 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <StarDisplay value={r.stars} size="sm" />
                    <span className="text-xs text-muted-foreground">{t("reputation.partner")} · {f.date(r.created_at)}</span>
                  </div>
                  {r.tags.length ? (
                    <ul className="flex flex-wrap gap-1">
                      {r.tags.map((tag) => <li key={tag} className="rounded-full bg-muted px-2 py-0.5 text-xs">{t(`tags.${tag}`)}</li>)}
                    </ul>
                  ) : null}
                  <p className="text-sm text-pretty break-words whitespace-pre-line">{r.comment}</p>
                </li>
              ))}
            </ul>
            {reviews.length < total ? (
              <Button type="button" variant="outline" className="justify-self-start" disabled={loadingMore} aria-busy={loadingMore || undefined} onClick={more}>
                {t("reputation.loadMore")}
              </Button>
            ) : null}
            {reviewsFailed ? <p role="alert" className="text-sm text-danger">{t("reputation.error")}</p> : null}
          </>
        )}
      </section>
    </div>
  );
}

/**
 * Opens the reputation panel in a side sheet. `children` is the trigger content (e.g. a
 * `<ReputationBadge>`); defaults to a "See reputation" link-style button. Don't put it inside another
 * link or button (nested interactive elements): place it next to the card's main link.
 */
export function ReputationSheet({ orgSlug, orgId, orgName, children, className }: { orgSlug: string; orgId: string; orgName: string; children?: ReactNode; className?: string }) {
  const t = useT("ratings");
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label={children ? t("reputation.openNamed", { org: orgName }) : undefined}
          className={cn("inline-flex min-h-11 items-center gap-1 rounded-full text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:min-h-0", className)}
        >
          {children ?? t("reputation.open")}
        </button>
      </SheetTrigger>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{t("reputation.title", { org: orgName })}</SheetTitle>
          <SheetDescription>{t("reputation.description")}</SheetDescription>
        </SheetHeader>
        <div className="px-4 pb-6">{open ? <ReputationPanel orgSlug={orgSlug} orgId={orgId} /> : null}</div>
      </SheetContent>
    </Sheet>
  );
}
