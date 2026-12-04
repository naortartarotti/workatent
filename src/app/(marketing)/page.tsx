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
  const memberships = await listMemberships();
  // A platform admin with no organization (e.g. invited as admin) works from /admin.
  if (memberships.length === 0) redirect(user.isPlatformAdmin ? "/admin" : "/onboarding");
  redirect(`/workspace/${memberships[0].slug}/overview`);
}
