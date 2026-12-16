import Link from "next/link";
import { ArrowRight, EyeOff, MessageSquareText } from "lucide-react";
import { createClient } from "@/server/supabase/server";
import { PageHeader } from "@/components/shared/page-header";
import { SegmentedNav } from "@/components/shared/segmented-nav";
import { Pagination } from "@/components/shared/pagination";
import { EmptyState } from "@/components/shared/empty-state";
import { Panel } from "@/components/shared/card";
import { listRatingCommentsForAdmin } from "@/features/ratings/queries";
import { StarDisplay } from "@/features/ratings/components/stars";
import { HideCommentDialog } from "@/features/ratings/components/hide-comment-dialog";
import { getFormatter, getT } from "@/i18n/server";

export async function generateMetadata() {
  return { title: (await getT("ratings"))("admin.title") };
}

const FILTERS = ["visible", "all"] as const;

/** BR-9 /admin/ratings: rating comments, newest first. Visible-only by default; hide with a reason. The layout 404s non-admins; the RPC re-checks. */
export default async function AdminRatingsPage({ searchParams }: PageProps<"/admin/ratings">) {
  const sp = await searchParams;
  const filter = FILTERS.find((s) => s === sp.filter) ?? "visible";
  const page = Math.max(1, Number(sp.page ?? 1) || 1);
  const [db, t, f] = await Promise.all([createClient(), getT("ratings"), getFormatter()]);
  const { items, total, pageSize } = await listRatingCommentsForAdmin(db, { onlyVisible: filter === "visible", page });

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <PageHeader title={t("admin.title")} description={t("admin.description")} />
      <SegmentedNav
        label={t("admin.filterLabel")}
        active={filter}
        segments={FILTERS.map((s) => ({ key: s, label: t(`admin.filter.${s}`), href: `/admin/ratings?filter=${s}` }))}
      />

      {items.length === 0 ? (
        <EmptyState icon={MessageSquareText} title={t("admin.empty")} description={t("admin.emptyHint")} />
      ) : (
        <ul className="grid gap-3">
          {items.map((r) => (
            <li key={r.id}>
              <Panel className="grid gap-3 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <StarDisplay value={r.stars} size="sm" />
                    <span className="text-xs text-muted-foreground">{t(`direction.${r.direction}`)} · {f.date(r.created_at)}</span>
                  </div>
                  {r.comment_hidden_at ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
                      <EyeOff className="size-3.5" aria-hidden /> {t("admin.hiddenOn", { date: f.date(r.comment_hidden_at) })}
                    </span>
                  ) : null}
                </div>
                <p className="text-sm font-medium text-pretty break-words">{t("admin.fromTo", { rater: r.rater_org_name, ratee: r.ratee_org_name })}</p>
                {r.tags.length ? (
                  <ul className="flex flex-wrap gap-1">
                    {r.tags.map((tag) => <li key={tag} className="rounded-full bg-muted px-2 py-0.5 text-xs">{t(`tags.${tag}`)}</li>)}
                  </ul>
                ) : null}
                <p className={r.comment_hidden_at ? "text-sm text-pretty break-words whitespace-pre-line text-muted-foreground line-through" : "text-sm text-pretty break-words whitespace-pre-line"}>{r.comment}</p>
                {r.comment_hidden_reason ? <p className="text-xs text-muted-foreground">{t("admin.hiddenReason", { reason: r.comment_hidden_reason })}</p> : null}
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <Link href={`/admin/referrals/${r.referral_id}`} className="inline-flex min-h-11 items-center gap-1 text-sm font-medium underline-offset-4 hover:underline sm:min-h-0">
                    {t("admin.openReferral")} <ArrowRight className="size-3.5" aria-hidden />
                  </Link>
                  {!r.comment_hidden_at ? <HideCommentDialog ratingId={r.id} rateeName={r.ratee_org_name} /> : null}
                </div>
              </Panel>
            </li>
          ))}
        </ul>
      )}
      <Pagination base="/admin/ratings" params={{ filter }} page={page} total={total} pageSize={pageSize} />
    </div>
  );
}
