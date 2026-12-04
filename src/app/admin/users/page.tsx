import Link from "next/link";
import { Search, ShieldCheck, Users } from "lucide-react";
import { createClient } from "@/server/supabase/server";
import { Panel } from "@/components/shared/card";
import { PageHeader } from "@/components/shared/page-header";
import { StatusPill } from "@/components/shared/status-pill";
import { InitialsAvatar } from "@/components/shared/initials-avatar";
import { NativeSelect } from "@/components/shared/native-select";
import { Pagination } from "@/components/shared/pagination";
import { EmptyState } from "@/components/shared/empty-state";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ADMIN_PAGE_SIZE, searchTerm } from "@/features/admin/queries";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getFormatter, getGlobalT, getT } from "@/i18n/server";
import { getSessionUser } from "@/server/auth/context";
import { DeleteUserDialog } from "@/features/admin/components/delete-user-dialog";
import { InvitePlatformAdminDialog, PlatformAdminToggle } from "@/features/admin/components/platform-admin-controls";

export async function generateMetadata() {
  return { title: (await getT("admin"))("users.title") };
}

const FILTERS = ["all", "admins", "notOnboarded"] as const;

export default async function AdminUsersPage({ searchParams }: PageProps<"/admin/users">) {
  const sp = await searchParams;
  const q = searchTerm(sp.q);
  const filter = FILTERS.find((s) => s === sp.filter) ?? "all";
  const page = Math.max(1, Number(sp.page ?? 1) || 1);
  const [db, t, tg, f, me] = await Promise.all([createClient(), getT("admin"), getGlobalT(), getFormatter(), getSessionUser()]);

  let query = db
    .from("profiles")
    .select("id, full_name, email, is_platform_admin, onboarded_at, created_at, organization_memberships(role, status, organization:organizations(id, name))", { count: "exact" })
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .range((page - 1) * ADMIN_PAGE_SIZE, page * ADMIN_PAGE_SIZE - 1);
  if (q) query = query.or(`full_name.ilike.%${q}%,email.ilike.%${q}%`);
  if (filter === "admins") query = query.eq("is_platform_admin", true);
  if (filter === "notOnboarded") query = query.is("onboarded_at", null);
  const { data, count, error } = await query;
  if (error) throw error;
  const rows = data ?? [];

  return (
    <div className="grid gap-6">
      <PageHeader title={t("users.title")} description={t("users.description")} actions={<InvitePlatformAdminDialog />} />

      <form className="flex flex-col gap-2 sm:flex-row" role="search" action="/admin/users">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input name="q" defaultValue={q} placeholder={t("users.search")} className="pl-10" aria-label={t("users.search")} />
        </div>
        <div className="sm:w-56">
          <NativeSelect name="filter" defaultValue={filter} aria-label={t("users.filterLabel")}>
            {FILTERS.map((s) => (
              <option key={s} value={s}>{t(`users.filter.${s}`)}</option>
            ))}
          </NativeSelect>
        </div>
        <Button type="submit" variant="secondary">{t("filters.apply")}</Button>
      </form>

      {rows.length === 0 ? (
        <EmptyState icon={Users} title={t("users.empty")} description={t("orgs.emptyHint")} />
      ) : (
        <Panel className="overflow-hidden p-0">
          <Table variant="panel" stackOnMobile className="sm:min-w-[760px]">
            <TableCaption className="sr-only">{t("users.title")}</TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">{t("users.name")}</TableHead>
                <TableHead scope="col">{t("users.organizations")}</TableHead>
                <TableHead scope="col">{t("users.onboarding")}</TableHead>
                <TableHead scope="col">{t("users.joined")}</TableHead>
                <TableHead scope="col"><span className="sr-only">{t("users.actions")}</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((u) => (
                <TableRow key={u.id} className="align-top">
                  <TableCell className="align-top">
                    <div className="flex items-center gap-3">
                      <InitialsAvatar name={u.full_name || u.email} className="size-9" />
                      <span className="min-w-0">
                        <span className="flex items-center gap-1.5 font-medium">
                          <span className="truncate">{u.full_name || "—"}</span>
                          {u.is_platform_admin ? <ShieldCheck className="size-4 text-info" aria-label={t("users.platformAdminBadge")} /> : null}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">{u.email}</span>
                      </span>
                    </div>
                  </TableCell>
                  <TableCell data-label={t("users.organizations")} className="align-top whitespace-normal">
                    {u.organization_memberships.length === 0 ? (
                      <span className="text-muted-foreground">—</span>
                    ) : (
                      <ul className="flex flex-wrap gap-1.5 max-sm:justify-end">
                        {u.organization_memberships.map((m) =>
                          m.organization ? (
                            <li key={m.organization.id}>
                              <Link
                                href={`/admin/organizations/${m.organization.id}`}
                                title={tg(`labels.role.${m.role}`)}
                                className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-xs font-medium hover:bg-accent"
                              >
                                {m.organization.name}
                                <span className="text-muted-foreground">· {tg(`labels.role.${m.role}`)}</span>
                              </Link>
                            </li>
                          ) : null,
                        )}
                      </ul>
                    )}
                  </TableCell>
                  <TableCell data-label={t("users.onboarding")} className="align-top">{u.onboarded_at ? <StatusPill tone="success" label={t("users.onboarded")} /> : <StatusPill tone="warning" label={t("users.pending")} />}</TableCell>
                  <TableCell data-label={t("users.joined")} className="align-top text-muted-foreground">{f.date(u.created_at)}</TableCell>
                  <TableCell data-label={t("users.actions")} className="align-top text-right">
                    {u.id === me?.id ? null : (
                      <div className="flex flex-wrap justify-end gap-2">
                        <PlatformAdminToggle userId={u.id} name={u.full_name || u.email} isAdmin={u.is_platform_admin} />
                        {u.is_platform_admin ? null : <DeleteUserDialog userId={u.id} email={u.email} />}
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Panel>
      )}
      <Pagination base="/admin/users" params={{ ...(q ? { q } : {}), filter }} page={page} total={count ?? 0} pageSize={ADMIN_PAGE_SIZE} />
    </div>
  );
}
