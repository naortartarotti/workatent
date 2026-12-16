import Link from "next/link";
import { Check, ChevronRight, Sparkles } from "lucide-react";
import { Panel } from "@/components/shared/card";
import { MatchScore } from "@/features/matching/components/match-score";
import { asEvidence } from "@/features/matching/queries";
import { evidenceText } from "@/features/matching/evidence";
import { getFormatter, getGlobalT, getT } from "@/i18n/server";
import type { BestOpportunity, OverviewData } from "../data";

/**
 * Top three candidate → partner job matches still awaiting a decision. One row per job, led by its
 * best-scoring candidate; the full list stays on the Opportunities page.
 */
export async function BestOpportunities({ base, data }: { base: string; data: OverviewData }) {
  const t = await getT("overview");
  const list = data.bestOpportunities;

  return (
    <section aria-labelledby="best-title" className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <header className="flex items-baseline justify-between gap-3">
        <h2 id="best-title" className="min-w-0 text-lg font-semibold tracking-tight">{t("best.title")}</h2>
        {list.length ? (
          <Link href={`${base}/opportunities`} className="shrink-0 text-sm font-medium underline-offset-4 hover:underline">
            {t("best.viewAll")}
          </Link>
        ) : null}
      </header>

      {list.length === 0 ? (
        <div className="flex items-center gap-3 rounded-2xl border border-dashed border-border px-4 py-4 text-sm text-muted-foreground">
          <Sparkles className="size-5 shrink-0" aria-hidden />
          <span>
            {data.setup.hasActiveCandidate ? (
              t("best.empty")
            ) : (
              <>
                {t("best.noneInactive")}{" "}
                <Link href={`${base}/candidates`} className="font-medium text-foreground underline-offset-4 hover:underline">{t("best.noneInactiveLink")}</Link>{" "}
                {t("best.noneInactiveTail")}
              </>
            )}
          </span>
        </div>
      ) : (
        <Panel className="p-2 sm:p-3">
          {/* The divider starts at the text column, not under the score square. */}
          <ul className="[&>li+li_[data-row-body]]:border-t [&>li+li_[data-row-body]]:border-border/60">
            {list.map((o) => (
              <li key={o.jobId}>
                <OpportunityRow base={base} o={o} />
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </section>
  );
}

/** The required skills the candidate matched, from the engine's own reason ("a, b, c +2 more"). */
function matchedSkills(reasons: unknown): { skills: string[]; extra: number } | null {
  const e = asEvidence(reasons).find((r) => r.key === "requiredSkillsMatched");
  const raw = e?.vars?.skills;
  if (typeof raw !== "string" || !raw) return null;
  const m = raw.match(/^(.*?) \+(\d+) more$/);
  const skills = (m ? m[1] : raw).split(", ").filter(Boolean);
  return { skills, extra: m ? Number(m[2]) : 0 };
}

async function OpportunityRow({ base, o }: { base: string; o: BestOpportunity }) {
  const [t, tg, f] = await Promise.all([getT("overview"), getGlobalT(), getFormatter()]);
  const top = o.top;
  const more = o.candidateCount - 1;
  const href = `${base}/opportunities?match=${top.match_id}`;
  // Middle column: the matched required skills as chips; otherwise the engine's first stated reason.
  const skills = matchedSkills(top.reasons);
  const reason = skills ? null : asEvidence(top.reasons)[0];
  const shown = skills?.skills.slice(0, 3) ?? [];
  const hidden = skills ? skills.skills.length - shown.length + skills.extra : 0;
  const fee =
    top.referral_fee_minor !== null && top.referral_fee_currency
      ? f.money(top.referral_fee_minor, top.referral_fee_currency, { whole: top.referral_fee_minor % 100 === 0 })
      : null;

  return (
    // The whole row opens the match; the "+N more" link sits above the row link (z-10).
    <div className="group relative flex items-center gap-3 rounded-2xl px-3 transition-colors hover:bg-muted/60 sm:gap-4">
      <MatchScore score={top.score} band={top.score_band} size="md" className="my-2.5" />
      <div
        data-row-body
        className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 py-2.5 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1.4fr)_auto]"
      >
        <div className="min-w-0">
          <Link href={href} className="block truncate text-sm font-semibold after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none group-has-[a:focus-visible]:underline">
            {o.jobTitle}
          </Link>
          <p className="flex min-w-0 items-center gap-x-1.5 text-sm text-muted-foreground">
            <span className="truncate">
              <span className="text-foreground">{top.candidate_name}</span> · {o.jobOrg}
            </span>
            {more > 0 ? (
              <Link href={`${base}/opportunities?job=${o.jobId}`} className="relative z-10 shrink-0 underline-offset-4 hover:text-foreground hover:underline">
                · {t("best.more", { count: more })}
              </Link>
            ) : null}
          </p>
        </div>

        <div className="hidden min-w-0 items-center gap-1.5 overflow-hidden md:flex">
          {shown.length ? (
            <>
              <Check className="size-3.5 shrink-0 text-success" aria-hidden />
              {shown.map((s) => (
                <span key={s} className="truncate rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{s}</span>
              ))}
              {hidden > 0 ? <span className="shrink-0 text-xs text-muted-foreground">+{hidden}</span> : null}
            </>
          ) : reason ? (
            <p className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
              <Check className="size-3.5 shrink-0 text-success" aria-hidden />
              <span className="truncate">{evidenceText(reason, tg)}</span>
            </p>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {/* BR-7: the partner's referral fee (own-job rows have none). */}
          {fee ? (
            <span className="text-sm font-semibold text-success tabular-nums">
              <span aria-hidden>{fee}</span>
              <span className="sr-only">{t("best.fee", { amount: fee })}</span>
            </span>
          ) : null}
          <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
        </div>
      </div>
    </div>
  );
}
