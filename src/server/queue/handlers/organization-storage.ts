import "server-only";
import type { AdminClient } from "@/server/supabase/admin";

/** Buckets whose objects live under "<organization id>/<candidate id>/<file>". */
const ORG_BUCKETS = ["candidate-documents", "candidate-photos"] as const;
const PAGE = 1000;

async function listFiles(db: AdminClient, bucket: string, prefix: string): Promise<string[]> {
  const out: string[] = [];
  for (let offset = 0; ; offset += PAGE) {
    const { data, error } = await db.storage.from(bucket).list(prefix, { limit: PAGE, offset });
    if (error) throw error;
    if (!data?.length) break;
    for (const entry of data) {
      const path = `${prefix}/${entry.name}`;
      // Folders come back without an id; recurse one level (candidate folders).
      if (entry.id) out.push(path);
      else out.push(...(await listFiles(db, bucket, path)));
    }
    if (data.length < PAGE) break;
  }
  return out;
}

/**
 * Organization deletion (BR-5): removes the closed org's candidate files. Runs only for an org whose
 * tombstone is committed (deleted_at set), so a stray job can never wipe a live tenant's files.
 */
export async function purgeOrganizationStorage(db: AdminClient, organizationId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(organizationId)) throw new Error("invalid organization id");
  const { data: org, error } = await db.from("organizations").select("deleted_at").eq("id", organizationId).maybeSingle();
  if (error) throw error;
  if (!org?.deleted_at) return { removed: 0, skipped: "not_closed" };
  let removed = 0;
  for (const bucket of ORG_BUCKETS) {
    const paths = await listFiles(db, bucket, organizationId);
    for (let i = 0; i < paths.length; i += 100) {
      const batch = paths.slice(i, i + 100);
      const { error: rmErr } = await db.storage.from(bucket).remove(batch);
      if (rmErr) throw rmErr;
      removed += batch.length;
    }
  }
  return { removed };
}
