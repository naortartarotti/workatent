import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { InputError } from "@/server/actions/guard";
import { createAdminClient } from "@/server/supabase/admin";
import { msg } from "@/i18n/translate";

/**
 * Rate limiting for the signed-out auth actions (sign-in, sign-up, password reset).
 *
 * Those actions call Supabase Auth from the server, so GoTrue's own per-IP limits only see the
 * server's egress IP: one attacker could brute-force at the shared budget or lock everyone out.
 * This throttles per client IP and per email before Auth is called. Only SHA-256 hashes of the keys
 * reach the database (consume_anon_rate_limit, service_role only).
 */

/** The caller's IP as set by the platform proxy (Vercel overwrites x-real-ip / x-forwarded-for). */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-real-ip")?.trim() || h.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

const hashKey = (kind: string, value: string) => createHash("sha256").update(`${kind}:${value.toLowerCase()}`).digest("hex");

type Limit = { kind: "ip" | "email"; value: string; limit: number; windowSeconds: number };

/** Throws an InputError ("too many attempts") when any of the limits is exhausted. */
export async function throttleAuth(bucket: string, limits: Limit[]): Promise<void> {
  if (!process.env.SUPABASE_SECRET_KEY) {
    // Local development without a service key: Supabase's own limits still apply.
    if (process.env.NODE_ENV === "production") throw new Error("SUPABASE_SECRET_KEY is required for auth rate limiting");
    return;
  }
  const db = createAdminClient();
  for (const l of limits) {
    const { data, error } = await db.rpc("consume_anon_rate_limit", {
      p_key_hash: hashKey(l.kind, l.value),
      p_bucket: `${bucket}.${l.kind}`,
      p_limit: l.limit,
      p_window_seconds: l.windowSeconds,
    });
    if (error) throw error;
    if (data !== true) throw new InputError({ ok: false, error: msg("errors.rateLimited") });
  }
}
