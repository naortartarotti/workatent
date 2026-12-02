import "server-only";
import { z } from "zod";
import { getRequestContext } from "@/server/auth/context";
import type { OrganizationDeletionBlockers } from "./schemas";

const blockersSchema = z.object({
  referrals: z.number().int().nonnegative(),
  placements: z.number().int().nonnegative(),
  disputes: z.number().int().nonnegative(),
});

/**
 * What blocks closing the organization right now (BR-3): org-wide counts of referrals in progress / with an
 * open obligation, open or in-guarantee placements and open disputes. Tenant from the slug; members only.
 */
export async function getOrganizationDeletionBlockers(orgSlug: string): Promise<OrganizationDeletionBlockers> {
  const ctx = await getRequestContext(orgSlug);
  const { data, error } = await ctx.db.rpc("organization_deletion_blockers", { p_org: ctx.organizationId });
  if (error) throw error;
  return { openObligations: blockersSchema.parse(data) };
}
