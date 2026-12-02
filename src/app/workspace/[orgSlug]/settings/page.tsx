import { can, getRequestContext } from "@/server/auth/context";
import { OrgSettingsForm } from "@/features/organizations/components/org-settings-form";
import { Panel } from "@/components/shared/card";
import { SectionTitle } from "@/components/shared/page-header";
import { DeleteOrganizationZone } from "@/features/organizations/components/delete-organization";
import { getOrganizationDeletionBlockers } from "@/features/organizations/queries";
import { getT } from "@/i18n/server";

export async function generateMetadata() {
  return { title: (await getT("settings"))("title") };
}

export default async function SettingsPage({ params }: PageProps<"/workspace/[orgSlug]/settings">) {
  const { orgSlug } = await params;
  const [ctx, t] = await Promise.all([getRequestContext(orgSlug), getT("settings")]);
  // team:manage is the org_admin-only permission; only an organization admin can close the org (BR-1).
  const isAdmin = can(ctx, "team:manage");
  const deletionBlockers = isAdmin ? await getOrganizationDeletionBlockers(orgSlug) : null;
  return (
    <div className="grid gap-6">
      <Panel className="max-w-2xl">
        <SectionTitle>{t("organization.title")}</SectionTitle>
        <OrgSettingsForm orgSlug={orgSlug} name={ctx.organizationName} currency={ctx.currency} disabled={!isAdmin} />
      </Panel>
      {deletionBlockers ? <DeleteOrganizationZone orgSlug={orgSlug} orgName={ctx.organizationName} blockers={deletionBlockers} /> : null}
    </div>
  );
}
