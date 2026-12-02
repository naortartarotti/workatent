/**
 * BR-7 (organization-deletion): a partner organization that was closed keeps its row as a tombstone
 * with `deleted_at` set. Read it defensively so views work whether or not the select includes it yet.
 */
export function isClosedOrg(org: unknown): boolean {
  if (!org || typeof org !== "object" || !("deleted_at" in org)) return false;
  return Boolean((org as { deleted_at?: string | null }).deleted_at);
}
