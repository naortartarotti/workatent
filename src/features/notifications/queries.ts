import "server-only";
import type { RequestContext } from "@/server/auth/context";
import { isPastLastPage } from "@/lib/search";

export const NOTIFICATION_PAGE_SIZE = 25;

/** One page of the signed-in user's notifications, newest first, plus how many are unread in total. */
export async function listNotifications(ctx: RequestContext, opts: { page?: number }) {
  let page = Math.max(1, opts.page ?? 1);
  const run = () =>
    ctx.db
      .from("notifications")
      .select("id, kind, title, body, link, read_at, created_at, organizations(slug)", { count: "exact" })
      .eq("user_id", ctx.userId)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range((page - 1) * NOTIFICATION_PAGE_SIZE, page * NOTIFICATION_PAGE_SIZE - 1);
  const [first, unread] = await Promise.all([
    run(),
    ctx.db.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", ctx.userId).is("read_at", null),
  ]);
  let list = first;
  // A stale ?page= past the last row: show the first page instead of an error.
  if (isPastLastPage(list.error) && page > 1) { page = 1; list = await run(); }
  if (list.error) throw list.error;
  return { rows: list.data ?? [], total: list.count ?? 0, unread: unread.count ?? 0, page };
}
