"use client";

import type { OrgReputationSummary } from "../queries";
import { ReputationBadge } from "./reputation-badge";
import { ReputationSheet } from "./reputation-panel";

/**
 * Compact partner reputation for cards and rows (BR-7): the badge, opening the full reputation sheet.
 * A button: never put it inside a link. Over a stretched-link row it sits above the link (z-10).
 */
export function PartnerReputation({
  orgSlug,
  orgId,
  orgName,
  summary,
  className,
}: {
  orgSlug: string;
  orgId: string;
  orgName: string;
  summary: OrgReputationSummary | null | undefined;
  className?: string;
}) {
  return (
    <ReputationSheet orgSlug={orgSlug} orgId={orgId} orgName={orgName} className={className ?? "relative z-10 shrink-0"}>
      <ReputationBadge summary={summary} size="sm" />
    </ReputationSheet>
  );
}
