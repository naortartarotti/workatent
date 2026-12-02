import Link from "next/link";
import { Plus, Sparkles, Upload, Users } from "lucide-react";
import { canSeeAgency, getRequestContext } from "@/server/auth/context";
import { listCandidates, CANDIDATE_PAGE_SIZE } from "@/features/candidates/queries";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusPill } from "@/components/shared/status-pill";
import { SkillChips } from "@/components/shared/skill-chips";
import { EmptyState } from "@/components/shared/empty-state";
import { InitialsAvatar } from "@/components/shared/initials-avatar";
import { Panel } from "@/components/shared/card";
import { CANDIDATE_STATUS } from "@/lib/labels";
import { Pagination } from "@/components/shared/pagination";
import { Flash } from "@/components/shared/flash";
import { SegmentedNav } from "@/components/shared/segmented-nav";
import { getFormatter, getGlobalT, getT } from "@/i18n/server";
import { CandidateFilters } from "./candidate-filters";

export async function generateMetadata() {
  return { title: (await getT("candidates"))("title") };
}

export default async function CandidatesPage({ params, searchParams }: PageProps<"/workspace/[orgSlug]/candidates">) {
  const { orgSlug } = await params;
  const sp = await searchParams;
  const ctx = await getRequestContext(orgSlug);
  const q = typeof sp.q === "string" ? sp.q : "";
  const status = typeof sp.status === "string" ? sp.status : "all";
  const page = Number(sp.page ?? 1) || 1;
  const owner = sp.owner === "me" ? "me" : "team";
  const [{ rows, total }, notMatching, othersOwned] = await Promise.all([
    listCandidates(ctx, { q, status, page, mine: owner === "me" }),
    ctx.db.from("candidates").select("id", { count: "exact", head: true }).eq("organization_id", ctx.organizationId).eq("status", "draft"),
    // RD-036: plain recruiters only ever see their own candidates, so there's no one else's to count.
    canSeeAgency(ctx)
      ? ctx.db.from("candidates").select("id", { count: "exact", head: true }).eq("organization_id", ctx.organizationId).neq("owner_id", ctx.userId)
      : Promise.resolve({ count: 0 }),
  ]);
  const draftCount = notMatching.count ?? 0;
  // The recruiter column only adds information when someone else on the team owns candidates.
  const showOwner = (othersOwned.count ?? 0) > 0;
  const base = `/workspace/${orgSlug}/candidates`;
  const [t, tg, tc, f] = await Promise.all([getT("candidates"), getGlobalT(), getT("common"), getFormatter()]);
  const scopeHref = (o: string) => `${base}?${new URLSearchParams({ ...(q ? { q } : {}), ...(status !== "all" ? { status } : {}), ...(o === "me" ? { owner: "me" } : {}) })}`;
  const statuses = (Object.keys(CANDIDATE_STATUS) as (keyof typeof CANDIDATE_STATUS)[]).filter((k) => k !== "deleted");

  return (
    <div className="grid gap-6">
      <PageHeader
        title={t("title")}
        description={t("list.description")}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href={`${base}/import`}>
                <Upload className="size-4" aria-hidden /> {t("list.importCsv")}
              </Link>
            </Button>
            <Button asChild>
              <Link href={`${base}/new`}>
                <Plus className="size-4" aria-hidden /> {t("list.addCandidate")}
              </Link>
            </Button>
          </>
        }
      />
      {sp.anonymized ? <Flash message={t("list.anonymized")} /> : null}
      {draftCount > 0 && status !== "draft" ? (
        <div className="flex flex-col gap-3 rounded-3xl border border-border/60 bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-3 text-sm">
            <Sparkles className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
            <span>
              <span className="font-medium">{t("list.notMatching", { count: draftCount })}</span>{" "}
              <span className="text-muted-foreground">{t("list.notMatchingHint")}</span>
            </span>
          </p>
          <Button variant="outline" size="sm" asChild className="shrink-0">
            <Link href={`${base}?status=draft`}>{t("list.showThem")}</Link>
          </Button>
        </div>
      ) : null}

      {showOwner || owner === "me" ? (
        <SegmentedNav
          label={tc("ownerScope.label")}
          active={owner}
          segments={[
            { key: "team", label: tc("ownerScope.team"), href: scopeHref("team") },
            { key: "me", label: tc("ownerScope.mine"), href: scopeHref("me") },
          ]}
        />
      ) : null}
      <CandidateFilters
        action={base}
        q={q}
        status={status}
        owner={owner}
        searchPlaceholder={t("list.searchPlaceholder")}
        searchLabel={t("list.searchLabel")}
        statusLabel={t("list.statusFilter")}
      >
        <option value="all">{t("list.allStatuses")}</option>
        {statuses.map((k) => (
          <option key={k} value={k}>
            {tg(`labels.candidateStatus.${k}`)}
          </option>
        ))}
      </CandidateFilters>

      {rows.length === 0 ? (
        <EmptyState
          icon={Users}
          title={q || status !== "all" ? t("list.emptyFilteredTitle") : t("list.emptyTitle")}
          description={
            q || status !== "all"
              ? t("list.emptyFilteredBody")
              : t("list.emptyBody")
          }
          action={
            <Button asChild>
              <Link href={`${base}/new`}>{t("list.addCandidate")}</Link>
            </Button>
          }
        />
      ) : (
        <Panel className="overflow-hidden p-0">
          <Table variant="panel" stackOnMobile className="sm:min-w-[720px]">
            <TableCaption className="sr-only">{t("list.caption", { total })}</TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">{t("list.columns.candidate")}</TableHead>
                <TableHead scope="col">{t("list.columns.seniority")}</TableHead>
                <TableHead scope="col">{t("list.columns.skills")}</TableHead>
                {showOwner ? <TableHead scope="col">{t("list.columns.owner")}</TableHead> : null}
                <TableHead scope="col">{t("list.columns.updated")}</TableHead>
                <TableHead scope="col" className="text-right">{t("list.columns.status")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="whitespace-normal">
                    <Link href={`${base}/${c.id}`} className="flex items-center gap-3 rounded-lg focus-visible:outline-2">
                      <InitialsAvatar name={c.full_name} className="size-10 bg-tile-brand text-avatar-foreground" />
                      <span className="min-w-0">
                        <span className="flex items-center gap-2">
                          <span className="truncate text-base font-semibold">{c.full_name}</span>
                          {c.source === "integration" || c.source === "api" ? <span className="shrink-0 rounded-full bg-violet-soft px-2 py-0.5 text-xs font-medium text-violet">{tc("imported")}</span> : null}
                        </span>
                        <span className="block truncate text-sm text-muted-foreground">
                          {[c.headline, [c.location_city, c.location_region].filter(Boolean).join(", ")].filter(Boolean).join(" · ") || "—"}
                        </span>
                      </span>
                    </Link>
                  </TableCell>
                  <TableCell data-label={t("list.columns.seniority")}>{c.seniority ? tg(`labels.seniority.${c.seniority}`) : "—"}</TableCell>
                  <TableCell data-label={t("list.columns.skills")}>
                    <SkillChips skills={c.skills} max={3} />
                  </TableCell>
                  {showOwner ? <TableCell data-label={t("list.columns.owner")} className="text-muted-foreground">{c.owner?.full_name || "—"}</TableCell> : null}
                  <TableCell data-label={t("list.columns.updated")} className="text-muted-foreground">{f.relative(c.updated_at)}</TableCell>
                  <TableCell data-label={t("list.columns.status")} className="sm:text-right">
                    <StatusPill tone={CANDIDATE_STATUS[c.status].tone} label={tg(`labels.candidateStatus.${c.status}`)} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Panel>
      )}
      <Pagination base={base} params={{ q, status, ...(owner === "me" ? { owner } : {}) }} page={page} total={total} pageSize={CANDIDATE_PAGE_SIZE} />
    </div>
  );
}
