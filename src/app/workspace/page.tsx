import { redirect } from "next/navigation";
import { listMemberships, requireUser } from "@/server/auth/context";

/**
 * `/workspace` has no screen of its own: send the person to their first organization, or to the
 * create/join flow when they have none (e.g. right after closing their organization).
 */
export default async function WorkspaceIndex() {
  await requireUser();
  const memberships = await listMemberships();
  if (memberships.length === 0) redirect("/onboarding");
  redirect(`/workspace/${memberships[0].slug}/overview`);
}
