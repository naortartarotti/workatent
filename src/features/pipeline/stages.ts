/**
 * Hiring pipeline for accepted referrals. Plain module (no "use client"), shared by the page and the board.
 * The allowed moves are NOT defined here: they come from `referral_transitions` (actor_side = target),
 * the same table `transition_referral()` enforces.
 */

/** Board columns, left to right. Labels come from `labels.referralStatus.<status>`. */
export const PIPELINE_STAGES = ["accepted", "interviewing", "offer", "hired"] as const;
export type PipelineStage = (typeof PIPELINE_STAGES)[number];

/** Ends of the journey without a hire. They share the last column. */
export const PIPELINE_CLOSED = ["rejected", "cancelled", "withdrawn"] as const;

/** Stages still in progress, each with its own column. */
export const PIPELINE_ACTIVE = ["accepted", "interviewing", "offer"] as const;

/**
 * Board columns, left to right (partner-ratings BR-1): the last one, "Closed", groups `hired` and the
 * closed statuses — the end of the pipeline, where both sides rate each other.
 */
export const PIPELINE_COLUMNS = [...PIPELINE_ACTIVE, "closed"] as const;
export type PipelineColumn = (typeof PIPELINE_COLUMNS)[number];

/**
 * Statuses moved to Hired with mark_referral_hired (start date + optional note), not by a plain transition
 * (referral-fee-pivot BR-5). The RPC also accepts submitted / under_review / info_requested.
 */
export const HIRE_FROM: readonly string[] = ["accepted", "interviewing", "offer"];

export type PipelineTransition = { from_status: string; to_status: string; requires_reason: boolean; requires_active_agreement: boolean };

/** Where a card can go: a column, or "hired" (Mark as hired, which lands in Closed). */
export type PipelineTarget = PipelineColumn | "hired";

/** What a drop (or a card action) does. Computed on the server, per card. */
export type PipelineMove = { kind: "transition"; to: string; requiresReason: boolean } | { kind: "hire" };

/** The one status line shown on a card, decided on the server. */
export type PipelineCardState = "hired" | "closed" | "viewOnly" | "hireReported" | "ready";

export type PipelineCard = {
  id: string;
  status: string;
  version: number;
  jobId: string;
  jobTitle: string;
  /** Disclosed name when the partner shared it, otherwise the anonymous label. */
  candidateName: string;
  candidateLabel: string;
  partner: string | null;
  fitScore: number | null;
  /** When the referral entered its current status. */
  stageSince: string;
  /** Who on the hiring team accepted it: the person driving it through the pipeline. */
  owner: string | null;
  /** The current user may move this card (they accepted it, or its owner left the team). */
  canMove: boolean;
  /** BR-7: the referral fee frozen when the referral was sent; null for older referrals without one. */
  referralFee: { feeMinor: number; currency: string } | null;
  /** BR-5: start date recorded by mark_referral_hired (hired cards). */
  hiredStartDate: string | null;
  /** BR-5: the sourcing side reported a hire (signal shown on the card until the hiring side marks it). */
  hireReportedAt: string | null;
  /** partner-ratings BR-2: closed (or hired) after being accepted, between two orgs: both sides can rate. */
  rateable: boolean;
  /** Column the card sits in (hired and the closed statuses share "closed"). */
  column: PipelineColumn;
  /** Moves this viewer may make, by target. Empty when the card can't move. */
  moves: Partial<Record<PipelineTarget, PipelineMove>>;
  /** Next step forward (next stage, then "hired" after Offer), only when that move is allowed. */
  next: PipelineTarget | null;
  /** Can be dragged by this viewer. */
  draggable: boolean;
  state: PipelineCardState;
};
