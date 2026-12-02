import "server-only";
import { assertCan, type RequestContext } from "@/server/auth/context";
import { isPastLastPage, searchTerm } from "@/lib/search";

export const AUDIT_PAGE_SIZE = 50;

/**
 * One page of the organization's audit log, newest first. Which rows a role reads is still decided by
 * the audit_select policy (sanction events: org_admin only). `q` narrows by the action code or the
 * record type, the two columns the table shows as codes.
 */
export async function listAuditEvents(ctx: RequestContext, opts: { q?: string; page?: number }) {
  assertCan(ctx, "audit:read");
  let page = Math.max(1, opts.page ?? 1);
  const run = async () => {
  const q = searchTerm(opts.q);
  let query = ctx.db
    .from("audit_events")
    .select("id, action, entity_type, entity_id, created_at, metadata, actor:profiles!audit_events_actor_profile_fk(full_name, email)", { count: "exact" })
    .eq("organization_id", ctx.organizationId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range((page - 1) * AUDIT_PAGE_SIZE, page * AUDIT_PAGE_SIZE - 1);
  if (q) query = query.or(`action.ilike.%${q}%,entity_type.ilike.%${q}%`);
  return query;
  };
  let res = await run();
  if (isPastLastPage(res.error) && page > 1) { page = 1; res = await run(); }
  const { data, count, error } = res;
  if (error) throw error;
  return { rows: data ?? [], total: count ?? 0, page };
}
