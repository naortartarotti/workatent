import { KpiTile } from "./kpi-tile";

/**
 * Compact label + value tile (match panel, job page). Use 3–4 in a row.
 * Kept for existing imports: it is `KpiTile size="compact"`; prefer that in new code.
 */
export function StatTile({ label, value, tone, hint, wrap = false }: { label: string; value: string; tone?: "success"; hint?: string; /** Let a text value wrap instead of truncating. */ wrap?: boolean }) {
  return <KpiTile size="compact" label={label} value={value} hint={hint} valueTone={tone} wrap={wrap} />;
}
