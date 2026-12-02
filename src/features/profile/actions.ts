"use server";

import { revalidatePath } from "next/cache";
import { guard, parse, rateLimit } from "@/server/actions/guard";
import { requireUser } from "@/server/auth/context";
import { createClient } from "@/server/supabase/server";
import { fromZodError, toActionError, type ActionResult } from "@/lib/actions/result";
import { msg } from "@/i18n/translate";
import { splitList } from "@/features/organizations/schemas";
import {
  changePasswordSchema,
  DELETE_ACCOUNT_ERRORS,
  deleteAccountSchema,
  profileSchema,
  type DeleteAccountError,
  type DeleteAccountResult,
} from "./schemas";

/** The signed-in person's own profile. RLS (profiles_update_self) limits the update to their row. */
export async function updateProfile(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    const user = await requireUser();
    const parsed = profileSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return fromZodError(parsed.error);
    const supabase = await createClient();
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: parsed.data.fullName,
        headline: parsed.data.headline || null,
        specialties: splitList(parsed.data.specialties),
        regions: splitList(parsed.data.regions),
      })
      .eq("id", user.id);
    if (error) return toActionError(error);
    // The name shows in the sidebar, the account menu and on records across every workspace.
    revalidatePath("/workspace", "layout");
    return { ok: true, message: msg("profile.messages.saved") };
  });
}

export async function changePassword(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    await requireUser();
    const parsed = changePasswordSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return fromZodError(parsed.error);
    const supabase = await createClient();
    await rateLimit(supabase, "profile.password", 5, 3600);
    const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
    if (error) {
      if (error.code === "same_password") return { ok: false, error: msg("profile.errors.samePassword"), fieldErrors: { password: [msg("profile.errors.samePassword")] } };
      if (error.code === "weak_password") return { ok: false, error: msg("auth.errors.weakPassword"), fieldErrors: { password: [msg("auth.errors.weakPassword")] } };
      if (error.code === "reauthentication_needed") return { ok: false, error: msg("profile.errors.reauthenticate") };
      return { ok: false, error: msg("errors.generic") };
    }
    return { ok: true, message: msg("profile.messages.passwordChanged") };
  });
}

const RPC_DELETE_ERRORS = new Set<DeleteAccountError>(DELETE_ACCOUNT_ERRORS.filter((e) => e !== "unknown"));

/**
 * Self-service account deletion (BR-1..BR-9). Everything happens in one SECURITY DEFINER RPC acting on
 * auth.uid() only; on success the local session cookies are cleared (the RPC already deleted the user's
 * auth sessions and refresh tokens) and the client navigates to `/?account=deleted`.
 */
export async function deleteOwnAccount(input: { confirmEmail: string }): Promise<DeleteAccountResult> {
  const result = await guard(async (): Promise<ActionResult> => {
    await requireUser();
    const { confirmEmail } = parse(deleteAccountSchema, input);
    const supabase = await createClient();
    await rateLimit(supabase, "profile.delete_account", 5, 3600);
    const { error } = await supabase.rpc("delete_own_account", { p_confirm_email: confirmEmail });
    if (error) {
      const code = error.message as DeleteAccountError;
      if (RPC_DELETE_ERRORS.has(code)) return { ok: false, error: code, code };
      console.error(JSON.stringify({ evt: "account.delete.error", code: error.code }));
      return { ok: false, error: "unknown", code: "unknown" };
    }
    // Sessions are gone server-side; "local" only clears this browser's auth cookies (no extra Auth call).
    await supabase.auth.signOut({ scope: "local" });
    return { ok: true };
  });
  if (result.ok) return { ok: true };
  const code = result.code as DeleteAccountError | undefined;
  return { ok: false, error: code && RPC_DELETE_ERRORS.has(code) ? code : "unknown" };
}
