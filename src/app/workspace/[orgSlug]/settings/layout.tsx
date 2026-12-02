import { getRequestContext } from "@/server/auth/context";
import { PageHeader } from "@/components/shared/page-header";
import { SettingsNav, type SettingsTab } from "@/components/layout/settings-nav";
import { getT } from "@/i18n/server";

export default async function SettingsLayout({ children, params }: LayoutProps<"/workspace/[orgSlug]/settings">) {
  const { orgSlug } = await params;
  // N10 (BR-34): the layout opts in to settlement mode; each settings page still opts in (team,
  // standing) or stays default-deny (organization, connectors, compliance, privacy, audit → S22-c).
  const [ctx, t] = await Promise.all([getRequestContext(orgSlug, { allowSettlement: true }), getT("settings")]);
  const base = `/workspace/${orgSlug}/settings`;
  const standing = ctx.membershipRole === "org_admin" ? [{ href: `${base}/standing`, label: t("nav.standing") }] : [];
  // Org-wide settings only; personal preferences (language, theme) live in the account menu.
  // Compliance is a landing page linking to privacy requests, audit log, network standing, reports and
  // the Network Rules; each keeps its own URL and its own permission check (see compliance/page.tsx).
  const items: SettingsTab[] = ctx.settlementMode
    ? [{ href: `${base}/team`, label: t("nav.team") }, ...standing]
    : [
        { href: base, label: t("nav.organization") },
        { href: `${base}/team`, label: t("nav.team") },
        { href: `${base}/connectors`, label: t("nav.connectors") },
        { href: `${base}/compliance`, label: t("nav.compliance"), match: [`${base}/privacy`, `${base}/audit`, `${base}/standing`] },
      ];
  return (
    <div className="grid gap-6">
      <PageHeader title={t("title")} description={t("description", { name: ctx.organizationName })} />
      <SettingsNav items={items} />
      {children}
    </div>
  );
}
