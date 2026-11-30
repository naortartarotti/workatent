// Pre-launch gate. With COMING_SOON=true every page is rewritten to /coming-soon (see src/proxy.ts).
// The team gets in by opening any URL once with ?preview=<COMING_SOON_BYPASS_TOKEN>; that sets a cookie.
// Remove the env var (and redeploy) on launch day. No `server-only` import: the proxy reads this too.

export const PREVIEW_COOKIE = "mh-preview";
export const PREVIEW_PARAM = "preview";
export const COMING_SOON_PATH = "/coming-soon";

export function isComingSoon(): boolean {
  const v = process.env.COMING_SOON?.trim().toLowerCase();
  return v === "true" || v === "1";
}

/** The bypass token, or undefined when unset/too short (then nobody can bypass the gate). */
export function bypassToken(): string | undefined {
  const t = process.env.COMING_SOON_BYPASS_TOKEN?.trim();
  return t && t.length >= 16 ? t : undefined;
}

/** Length-independent comparison so the token can't be guessed byte by byte from response timing. */
export function matchesBypassToken(candidate: string | null | undefined): boolean {
  const token = bypassToken();
  if (!token || !candidate) return false;
  let diff = candidate.length ^ token.length;
  for (let i = 0; i < token.length; i++) diff |= token.charCodeAt(i) ^ (candidate.charCodeAt(i) || 0);
  return diff === 0;
}

/** Routes that stay reachable while the gate is on: the page itself, crawler metadata, and
 * machine-to-machine endpoints that carry their own secret (Supabase auth email hook, pg_cron drain). */
export function isAlwaysAllowed(path: string): boolean {
  return (
    path === COMING_SOON_PATH ||
    path === "/robots.txt" ||
    path.startsWith("/opengraph-image") ||
    path === "/api/auth/send-email" ||
    path.startsWith("/api/cron/")
  );
}
