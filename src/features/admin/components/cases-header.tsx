import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { getAdminQueuesOnce } from "@/features/admin/queries";
import { getT } from "@/i18n/server";
import { cn } from "@/lib/utils";

export type CasesTab = "evidence" | "disputes" | "hireReports";

const TABS: { key: CasesTab; href: string }[] = [
  { key: "evidence", href: "/admin/evidence" },
  { key: "disputes", href: "/admin/disputes" },
  { key: "hireReports", href: "/admin/hire-reports" },
];

/**
 * One "Cases" header above the three placement-money queues (evidence, disputes, hire reports). Each tab
 * is a plain link to its existing page. Counts come from the layout's per-request queue read (no extra
 * query); hire reports has no cheap count, so it shows none.
 */
export async function CasesHeader({ active }: { active: CasesTab }) {
  const [t, queues] = await Promise.all([getT("admin"), getAdminQueuesOnce()]);
  const counts: Partial<Record<CasesTab, number>> = { evidence: queues.evidence, disputes: queues.disputes };
  return (
    <>
      <PageHeader title={t("cases.title")} description={t(`${active}.description`)} />
      <nav aria-label={t("cases.tabsLabel")} className="relative -mt-2 max-w-full min-w-0 overflow-x-auto [scrollbar-width:none]">
        <ul className="flex min-w-max gap-1 border-b border-border">
          {TABS.map((tab) => {
            const current = tab.key === active;
            const count = counts[tab.key];
            return (
              <li key={tab.key}>
                <Link
                  href={tab.href}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "-mb-px inline-flex min-h-11 items-center gap-2 border-b-2 px-3 text-sm font-medium whitespace-nowrap transition-colors sm:min-h-10",
                    current ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t(`cases.tabs.${tab.key}`)}
                  {count ? (
                    <span className="min-w-5 rounded-full bg-muted px-1.5 text-center text-xs text-muted-foreground tabular-nums">
                      {count > 99 ? "99+" : count}
                      <span className="sr-only"> {t("nav.pending")}</span>
                    </span>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
