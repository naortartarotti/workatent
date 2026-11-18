import Link from "next/link";
import { ChevronRight, Flag, History, ScrollText, ShieldCheck, UserRoundSearch, type LucideIcon } from "lucide-react";
import { can, getRequestContext } from "@/server/auth/context";
import { Panel } from "@/components/shared/card";
import { listMyConductReports } from "@/features/network-rules/queries";
import { getT } from "@/i18n/server";

export async function generateMetadata() {
  return { title: (await getT("settings"))("nav.compliance") };
}

type Section = { key: string; href: string; title: string; description: string; icon: LucideIcon };

/**
 * Settings › Compliance: one list of the records and rules that keep the organization accountable.
 * Every row keeps the visibility it had before (privacy:manage, audit:read, org admin for standing,
 * "Your reports" only when there is a report, Network Rules for everyone); the target pages still
 * check permissions on their own.
 */
export default async function CompliancePage({ params }: PageProps<"/workspace/[orgSlug]/settings/compliance">) {
  const { orgSlug } = await params;
  const ctx = await getRequestContext(orgSlug);
  const isOrgAdmin = ctx.membershipRole === "org_admin";
  const [t, tn, reports] = await Promise.all([getT("settings"), getT("network"), listMyConductReports(ctx, isOrgAdmin ? "org" : "mine").catch(() => [])]);
  const base = `/workspace/${orgSlug}`;
  const from = `${base}/settings/compliance`;

  const sections: Section[] = [
    ...(can(ctx, "privacy:manage") ? [{ key: "privacy", href: `${base}/settings/privacy`, title: t("nav.privacy"), description: t("compliance.privacy"), icon: UserRoundSearch }] : []),
    ...(can(ctx, "audit:read") ? [{ key: "audit", href: `${base}/settings/audit`, title: t("nav.audit"), description: t("compliance.audit"), icon: History }] : []),
    ...(isOrgAdmin ? [{ key: "standing", href: `${base}/settings/standing`, title: t("nav.standing"), description: t("compliance.standing"), icon: ShieldCheck }] : []),
    ...(reports.length ? [{ key: "reports", href: `${base}/reports`, title: tn("reports.menu"), description: t("compliance.reports"), icon: Flag }] : []),
    {
      key: "rules",
      href: `/network-rules?org=${encodeURIComponent(orgSlug)}&from=${encodeURIComponent(from)}`,
      title: tn("versions.footerLink"),
      description: t("compliance.rules"),
      icon: ScrollText,
    },
  ];

  return (
    <Panel className="p-2 sm:p-3">
      <ul className="divide-y divide-border/60">
        {sections.map((s) => (
          <li key={s.key}>
            <Link href={s.href} className="group flex min-h-14 items-center gap-3 rounded-2xl px-3 py-3 transition-colors hover:bg-muted/60 focus-visible:outline-2">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-muted" aria-hidden>
                <s.icon className="size-4 text-muted-foreground" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{s.title}</span>
                <span className="mt-0.5 block text-sm text-muted-foreground text-pretty">{s.description}</span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
