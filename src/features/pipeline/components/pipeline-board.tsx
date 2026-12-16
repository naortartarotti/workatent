"use client";

import Link from "next/link";
import { useMemo, useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { ArrowRight, BadgeCheck, CalendarClock, CheckCircle2, CircleDollarSign, CircleDot, CircleSlash, ExternalLink, Lock, MoreHorizontal, Star, X } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { InitialsAvatar } from "@/components/shared/initials-avatar";
import { StatusPill } from "@/components/shared/status-pill";
import { Button } from "@/components/ui/button";
import { DeclineDialog, chipReasonText } from "@/features/referrals/components/review-queue";
import { MarkHiredDialog } from "@/features/referrals/components/hire-dialogs";
import { transitionReferral } from "@/features/referrals/actions";
import { cn } from "@/lib/utils";
import { useFormatter, useGlobalT, useT } from "@/i18n/client";
import type { Paths } from "@/i18n/translate";
import type { Messages } from "@/i18n/messages";
import { HIRE_FROM, PIPELINE_ACTIVE, PIPELINE_CLOSED, PIPELINE_COLUMNS, type PipelineCard, type PipelineColumn, type PipelineTransition } from "../stages";

type ColumnKey = PipelineColumn;
/** Where a card can go: a column, or "hired" (Mark as hired, which lands in Closed). */
type Target = ColumnKey | "hired";
const COLUMNS: readonly ColumnKey[] = PIPELINE_COLUMNS;
const CLOSED = new Set<string>(PIPELINE_CLOSED);
// partner-ratings BR-1: hired and the closed statuses share the last column.
const columnOf = (status: string): ColumnKey => (status === "hired" || CLOSED.has(status) ? "closed" : (status as ColumnKey));

/** Column accent: same pastel tiles as the rest of the app. */
const ACCENT: Record<ColumnKey, string> = {
  accepted: "bg-tile-blue",
  interviewing: "bg-tile-lilac",
  offer: "bg-tile-yellow",
  closed: "bg-tile-green",
};

/** Card status pill: soft background + matching border, like the rest of the app's badges. */

/** What a drop (or a card action) will do. */
type Move = { kind: "transition"; to: string; requiresReason: boolean } | { kind: "hire" };

export function PipelineBoard({
  orgSlug,
  cards,
  transitions,
  canMove,
  showJob,
}: {
  orgSlug: string;
  cards: PipelineCard[];
  transitions: PipelineTransition[];
  canMove: boolean;
  /** Show the job title on cards (board across all jobs). */
  showJob: boolean;
}) {
  const t = useT("pipeline");
  const tg = useGlobalT();
  const [optimistic, setOptimistic] = useOptimistic(cards, (state, u: { id: string; status: string }) => state.map((c) => (c.id === u.id ? { ...c, status: u.status } : c)));
  const [, start] = useTransition();
  const [dragId, setDragId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<ColumnKey | null>(null);
  const [hireFor, setHireFor] = useState<PipelineCard | null>(null);
  const [closeFor, setCloseFor] = useState<{ card: PipelineCard; to: string } | null>(null);

  const tr = useT("referrals");
  const stageLabel = (s: string) => tg(`labels.referralStatus.${s}` as Paths<Messages>);
  // Button wording for a closing move ("Not selected", "Cancel"), same as on the referral page.
  const actionLabel = (to: string) => (to === "rejected" || to === "cancelled" ? tr(`actions.${to}`) : stageLabel(to));

  /** Allowed moves for one card, straight from referral_transitions (target side). */
  const movesFor = useMemo(() => {
    const byFrom = new Map<string, PipelineTransition[]>();
    for (const tr of transitions) byFrom.set(tr.from_status, [...(byFrom.get(tr.from_status) ?? []), tr]);
    return (card: PipelineCard, col: Target): Move | null => {
      // BR-5: marking hired is open to the job owner / managers as well as the pipeline owner (the RPC re-checks).
      if (col === "hired") return canMove && HIRE_FROM.includes(card.status) ? { kind: "hire" } : null;
      if (!canMove || !card.canMove) return null;
      // Dropping on Closed ends it without a hire; hiring goes through "Mark as hired" (start date dialog).
      const options = (byFrom.get(card.status) ?? []).filter((tr) => tr.to_status !== "hired" && columnOf(tr.to_status) === col);
      // Closing: "not selected" when the stage allows it, otherwise "cancelled".
      const tr = options.find((o) => o.to_status === "rejected") ?? options[0];
      if (!tr) return null;
      return { kind: "transition", to: tr.to_status, requiresReason: tr.requires_reason };
    };
  }, [transitions, canMove]);

  /** Next step forward: the next active stage, then "Mark as hired" after Offer. */
  const nextColumn = (card: PipelineCard): Target | null => {
    const i = PIPELINE_ACTIVE.indexOf(card.status as (typeof PIPELINE_ACTIVE)[number]);
    if (i < 0) return null;
    return i < PIPELINE_ACTIVE.length - 1 ? PIPELINE_ACTIVE[i + 1] : "hired";
  };

  const run = (card: PipelineCard, to: string, reason = "") => {
    start(async () => {
      setOptimistic({ id: card.id, status: to });
      const r = await transitionReferral(orgSlug, { referralId: card.id, to, reason, version: card.version });
      if (!r.ok) toast.error(r.error);
      else toast.success(t("moved", { stage: stageLabel(to) }));
    });
  };

  const apply = (card: PipelineCard, col: Target) => {
    const move = movesFor(card, col);
    if (!move) return;
    if (move.kind === "hire") setHireFor(card);
    else if (move.requiresReason) setCloseFor({ card, to: move.to });
    else run(card, move.to);
  };

  const dragged = dragId ? optimistic.find((c) => c.id === dragId) ?? null : null;

  return (
    <>
      {/* Part of the page, not a framed box: starts at the content's left edge, scrolls out to the screen's right
          edge (bleeds past main's padding), and fills the height below the header. Vertical scrolling stays on the page. */}
      <div className="-mx-4 flex min-h-[calc(100dvh-10.5rem)] flex-col overflow-x-auto overflow-y-hidden overscroll-x-contain pb-3 sm:-mr-8 sm:ml-0 lg:-mr-10">
        <div className="grid w-max flex-1 auto-cols-[20rem] grid-flow-col gap-3 px-4 sm:pl-0 sm:pr-8 lg:pr-10">
          {COLUMNS.map((col) => {
            // Closed: hired cards first (with their Hired pill), then the ones that ended without a hire.
            const list = optimistic.filter((c) => columnOf(c.status) === col).sort((a, b) => (col === "closed" ? Number(b.status === "hired") - Number(a.status === "hired") : 0));
            const droppable = dragged ? !!movesFor(dragged, col) : false;
            return (
              <section
                key={col}
                aria-labelledby={`col-${col}`}
                onDragOver={(e) => {
                  if (!droppable) return;
                  e.preventDefault();
                  setOverCol(col);
                }}
                onDragLeave={() => setOverCol((c) => (c === col ? null : c))}
                onDrop={(e) => {
                  e.preventDefault();
                  setOverCol(null);
                  if (dragged && droppable) apply(dragged, col);
                  setDragId(null);
                }}
                className={cn(
                  "flex min-w-0 flex-col rounded-2xl bg-muted/35 p-2 transition-colors",
                  dragged && droppable && "outline-2 outline-dashed outline-foreground/20",
                  overCol === col && "bg-muted outline-foreground/50",
                  dragged && !droppable && columnOf(dragged.status) !== col && "opacity-60",
                )}
              >
                <header className="flex items-center gap-2 px-2 pb-2 pt-1.5">
                  <span className={cn("size-2.5 rounded-full", ACCENT[col])} aria-hidden />
                  <h2 id={`col-${col}`} className="text-sm font-semibold">{col === "closed" ? t("closed") : stageLabel(col)}</h2>
                  <span className="ml-auto rounded-full bg-card px-2 py-0.5 text-xs font-medium tabular-nums text-muted-foreground">{list.length}</span>
                </header>
                <ul className="grid grid-cols-[minmax(0,1fr)] content-start gap-2">
                  {list.map((card) => (
                    <li key={card.id}>
                      <Card
                        orgSlug={orgSlug}
                        card={card}
                        showJob={showJob}
                        next={nextColumn(card)}
                        nextMove={nextColumn(card) ? movesFor(card, nextColumn(card)!) : null}
                        closeMove={movesFor(card, "closed")}
                        onApply={(c) => apply(card, c)}
                        draggable={canMove && card.canMove && columnOf(card.status) !== "closed"}
                        onDragStart={() => setDragId(card.id)}
                        onDragEnd={() => {
                          setDragId(null);
                          setOverCol(null);
                        }}
                        dragging={dragId === card.id}
                      />
                    </li>
                  ))}
                  {list.length === 0 ? <li className="rounded-2xl border border-dashed border-border px-3 py-6 text-center text-xs text-muted-foreground">{t("columnEmpty")}</li> : null}
                </ul>
              </section>
            );
          })}
        </div>
      </div>

      {hireFor ? (
        <MarkHiredDialog
          orgSlug={orgSlug}
          referralId={hireFor.id}
          version={hireFor.version}
          partner={hireFor.partner ?? ""}
          trigger={false}
          open
          onOpenChange={(o) => {
            if (o) return;
            // Opened from the card menu or a drop (no trigger): return focus to that card's menu (P-3).
            const back = hireFor.id;
            setHireFor(null);
            requestAnimationFrame(() => document.getElementById(`pipeline-menu-${back}`)?.focus());
          }}
        />
      ) : null}

      {/* Same reason chips as declining a referral; transition_referral takes text, so the chip label is the reason. */}
      <DeclineDialog
        open={!!closeFor}
        onOpenChange={(o) => !o && setCloseFor(null)}
        count={1}
        copy={closeFor ? {
          title: tr("actions.confirmTitle", { label: actionLabel(closeFor.to) }),
          description: <><span className="font-medium text-foreground">{closeFor.card.candidateName}</span> · {t("closeDialog.description")}</>,
          confirmLabel: actionLabel(closeFor.to),
        } : undefined}
        onConfirm={async (code, note) => {
          if (!closeFor) return false;
          run(closeFor.card, closeFor.to, chipReasonText(code, tr(`declineReasons.${code}`), note));
          return true;
        }}
      />
    </>
  );
}

function Card({
  orgSlug,
  card,
  showJob,
  next,
  nextMove,
  closeMove,
  onApply,
  draggable,
  onDragStart,
  onDragEnd,
  dragging,
}: {
  orgSlug: string;
  card: PipelineCard;
  showJob: boolean;
  next: Target | null;
  nextMove: Move | null;
  closeMove: Move | null;
  onApply: (col: Target) => void;
  draggable: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
  dragging: boolean;
}) {
  const t = useT("pipeline");
  const tg = useGlobalT();
  const f = useFormatter();
  const tr = useT("referrals");
  const closed = CLOSED.has(card.status);
  const stageLabel = (s: string) => tg(`labels.referralStatus.${s}` as Paths<Messages>);

  // One status per card, in priority order. Color only where it means something.
  const status: { label: string; tone: "success" | "warning" | "neutral" | "info"; hint?: string } =
    card.status === "hired"
      ? { label: stageLabel("hired"), tone: "success" }
      : closed
        ? { label: stageLabel(card.status), tone: "neutral" }
        : !card.canMove
          ? { label: t("status.viewOnly"), tone: "neutral", hint: card.owner ? t("ownerOnly", { name: card.owner }) : t("ownerOnlyUnknown") }
          : card.hireReportedAt
            ? { label: t("status.hireReported"), tone: "warning", hint: t("status.hireReportedHint") }
            : { label: t("status.ready"), tone: "info", hint: t("status.readyHint") };
  const StatusIcon = { success: CheckCircle2, warning: BadgeCheck, neutral: card.canMove || closed ? CircleSlash : Lock, info: CircleDot }[status.tone];
  const subtitle = [showJob ? card.jobTitle : card.candidateName !== card.candidateLabel ? card.candidateLabel : null, card.partner].filter(Boolean).join(" · ");

  return (
    <article
      draggable={draggable}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", card.id);
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      className={cn(
        "rounded-2xl border border-border/60 bg-card p-4 shadow-card transition-shadow",
        draggable && "cursor-grab active:cursor-grabbing hover:shadow-md",
        dragging && "opacity-40",
        closed && "opacity-75",
      )}
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <Link href={`/workspace/${orgSlug}/referrals/${card.id}`} className="block text-[15px] font-semibold leading-snug break-words underline-offset-4 hover:underline">
            {card.candidateName}
          </Link>
          {subtitle ? <p className="mt-1 text-sm leading-snug break-words text-muted-foreground">{subtitle}</p> : null}
        </div>
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button id={`pipeline-menu-${card.id}`} variant="outline" size="icon" className="size-8 shrink-0 rounded-lg! text-muted-foreground" aria-label={t("menu", { candidate: card.candidateName })}>
                <MoreHorizontal className="size-4" aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-48">
              {nextMove && next ? (
                <DropdownMenuItem onSelect={() => onApply(next)}>
                  <ArrowRight className="size-4" aria-hidden />
                  {next === "hired" ? tr("markHired.trigger") : t("moveTo", { stage: stageLabel(next) })}
                </DropdownMenuItem>
              ) : null}
              <DropdownMenuItem asChild>
                <Link href={`/workspace/${orgSlug}/referrals/${card.id}`}>
                  <ExternalLink className="size-4" aria-hidden />
                  {t("openReferral")}
                </Link>
              </DropdownMenuItem>
              {closeMove && closeMove.kind === "transition" ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onSelect={() => onApply("closed")}>
                    <X className="size-4" aria-hidden />
                    {tr(`actions.${closeMove.to as "rejected" | "cancelled"}`)}
                  </DropdownMenuItem>
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-foreground/80">
        {/* BR-7: the referral fee frozen when the referral was sent ("—" for older referrals without one). */}
        <span className="inline-flex items-center gap-1.5" title={tg("jobs.fee.title")}>
          <CircleDollarSign className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span className="sr-only">{tg("jobs.fee.title")}: </span>
          <span className={card.referralFee ? "tabular-nums" : "text-muted-foreground"}>
            {card.referralFee ? f.money(card.referralFee.feeMinor, card.referralFee.currency, { whole: card.referralFee.feeMinor % 100 === 0 }) : "—"}
          </span>
        </span>
        <span className="text-muted-foreground/60" aria-hidden>·</span>
        <span className="inline-flex items-center gap-1.5" title={`${t("inStage")} · ${f.dateTime(card.stageSince)}`}>
          <CalendarClock className="size-4 text-muted-foreground" aria-hidden />
          {/* Relative time can tick between the server render and hydration ("11" vs "12 minutes ago"). */}
          <span suppressHydrationWarning>{f.relative(card.stageSince)}</span>
        </span>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3 border-t border-border/60 pt-3">
        {card.owner ? (
          <span className="flex min-w-0 items-center gap-2 text-sm" title={t("ownerHint")}>
            <InitialsAvatar name={card.owner} className="size-6 text-[10px]" />
            <span className="break-words">{card.owner}</span>
          </span>
        ) : (
          <span />
        )}
        <StatusPill size="sm" tone={status.tone} icon={StatusIcon} label={status.label} title={status.hint} className="shrink-0" />
      </div>
      {/* partner-ratings: closed after acceptance, so both sides can rate (the referral page decides). */}
      {card.rateable ? (
        <Link
          href={`/workspace/${orgSlug}/referrals/${card.id}#rate-partner`}
          className="mt-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium underline-offset-4 hover:underline sm:min-h-0"
        >
          <Star className="size-3.5 text-muted-foreground" aria-hidden />
          {t("ratePartner")}
        </Link>
      ) : null}
    </article>
  );
}
