/**
 * BR-10 (self-account-deletion): a deleted account keeps its profile row as an anonymous tombstone
 * (`full_name = ''`, email `deleted-<id>@deleted.invalid`). Render sites use `profileName` so that
 * tombstone shows as "Deleted user" and never as the placeholder email.
 */
export const DELETED_EMAIL_SUFFIX = "@deleted.invalid";

type ProfileLike = { full_name?: string | null; email?: string | null } | null | undefined;

export function isDeletedProfile(profile: ProfileLike): boolean {
  return !!profile?.email?.endsWith(DELETED_EMAIL_SUFFIX);
}

/**
 * The name to show for a profile: its full name, the "Deleted user" label for a deleted account, or
 * `null` so the caller keeps its own fallback (email, "—", "Partner recruiter", …).
 */
export function profileName(profile: ProfileLike, deletedLabel: string): string | null {
  if (!profile) return null;
  const name = profile.full_name?.trim();
  if (name) return name;
  if (isDeletedProfile(profile)) return deletedLabel;
  return null;
}
