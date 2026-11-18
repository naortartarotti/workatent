import { z } from "zod";
import { msg } from "@/i18n/translate";
import { passwordSchema } from "@/features/auth/schemas";

export const profileSchema = z.object({
  fullName: z.string().trim().min(2, msg("auth.validation.nameRequired")).max(120, msg("auth.validation.nameTooLong")),
  headline: z.string().trim().max(160, msg("profile.validation.headlineTooLong")).optional(),
  specialties: z.string().trim().max(1000).optional(),
  regions: z.string().trim().max(1000).optional(),
});

export const changePasswordSchema = z
  .object({ password: passwordSchema, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: msg("auth.validation.passwordMismatch") });

/** BR-8: the user types their current email; the database compares it (case-insensitive, trimmed). */
export const deleteAccountSchema = z.object({
  confirmEmail: z.string().trim().min(3).max(320),
});

export const DELETE_ACCOUNT_ERRORS = ["confirm_mismatch", "last_admin", "open_obligations", "platform_admin", "unknown"] as const;
export type DeleteAccountError = (typeof DELETE_ACCOUNT_ERRORS)[number];
export type DeleteAccountResult = { ok: true } | { ok: false; error: DeleteAccountError };

export type AccountDeletionBlockers = {
  lastAdminOf: { slug: string; name: string }[];
  openObligationsIn: { slug: string; name: string }[];
  platformAdmin: boolean;
};
