import { redirect } from "next/navigation";
import { getSessionUser, listMemberships } from "@/server/auth/context";
import { HomePage } from "@/features/landing/components/home-page";
import { AccountDeletedNotice } from "@/features/landing/components/account-deleted-notice";
import { marketingMetadata } from "@/features/landing/metadata";

export const generateMetadata = () => marketingMetadata("home", "/");

/** Signed-in users go straight to their workspace; everyone else gets the marketing page. */
export default async function Home({ searchParams }: PageProps<"/">) {
  const [user, { account }] = await Promise.all([getSessionUser(), searchParams]);
  if (!user) {
    return (
      <>
        {account === "deleted" ? <AccountDeletedNotice /> : null}
        <HomePage />
      </>
    );
  }
  // Platform admins are admins only: they work from /admin, never in an organization workspace.
  if (user.isPlatformAdmin) redirect("/admin");
  const memberships = await listMemberships();
  if (memberships.length === 0) redirect("/onboarding");
  redirect(`/workspace/${memberships[0].slug}/overview`);
}
