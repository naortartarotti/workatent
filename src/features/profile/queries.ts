import "server-only";
import { z } from "zod";
import { requireUser } from "@/server/auth/context";
import { createClient } from "@/server/supabase/server";
import type { AccountDeletionBlockers } from "./schemas";

const orgRef = z.object({ slug: z.string(), name: z.string() });
const blockersSchema = z.object({
  last_admin_of: z.array(orgRef),
  open_obligations_in: z.array(orgRef),
  platform_admin: z.boolean(),
});

/**
 * What would block the signed-in user's account deletion right now (BR-4 / BR-5 / BR-7), so the
 * profile page can explain it before they try. The RPC acts on auth.uid() only.
 */
export async function getAccountDeletionBlockers(): Promise<AccountDeletionBlockers> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("account_deletion_blockers");
  if (error) throw error;
  const b = blockersSchema.parse(data);
  return { lastAdminOf: b.last_admin_of, openObligationsIn: b.open_obligations_in, platformAdmin: b.platform_admin };
}
