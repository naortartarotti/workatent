import { beforeAll, describe, expect, it } from "vitest";
import { admin, createUser, sql, type TestUser } from "./helpers";

// 20261203000300: platform admins grant / remove the platform admin role (admin_set_platform_admin).

let platform: TestUser, other: TestUser, target: TestUser;

const isAdmin = async (id: string) =>
  (await admin().from("profiles").select("is_platform_admin").eq("id", id).single()).data!.is_platform_admin;

beforeAll(async () => {
  [platform, other, target] = await Promise.all([
    createUser("pa-platform", { platformAdmin: true }),
    createUser("pa-other"),
    createUser("pa-target"),
  ]);
});

describe("admin_set_platform_admin", () => {
  it("a non-admin can't call it", async () => {
    const { error } = await other.client.rpc("admin_set_platform_admin", { p_user: target.id, p_is_admin: true });
    expect(error?.message).toBe("forbidden");
    expect(await isAdmin(target.id)).toBe(false);
  });

  it("a platform admin grants and removes the role; both are audited", async () => {
    expect((await platform.client.rpc("admin_set_platform_admin", { p_user: target.id, p_is_admin: true })).error).toBeNull();
    expect(await isAdmin(target.id)).toBe(true);
    // Idempotent: granting again changes nothing and logs nothing.
    expect((await platform.client.rpc("admin_set_platform_admin", { p_user: target.id, p_is_admin: true })).error).toBeNull();
    expect((await platform.client.rpc("admin_set_platform_admin", { p_user: target.id, p_is_admin: false })).error).toBeNull();
    expect(await isAdmin(target.id)).toBe(false);
    expect(sql(`select action from public.audit_events where entity_id = '${target.id}' and action like 'platform_admin.%'
                 and actor_id = '${platform.id}' order by created_at, action`)).toEqual(["platform_admin.granted", "platform_admin.revoked"]);
  });

  it("never on yourself", async () => {
    const { error } = await platform.client.rpc("admin_set_platform_admin", { p_user: platform.id, p_is_admin: false });
    expect(error?.message).toBe("admin_self");
    expect(await isAdmin(platform.id)).toBe(true);
  });

  it("never on a deleted account or an unknown id", async () => {
    const gone = await createUser("pa-gone");
    expect((await gone.client.rpc("delete_own_account", { p_confirm_email: gone.email })).error).toBeNull();
    expect((await platform.client.rpc("admin_set_platform_admin", { p_user: gone.id, p_is_admin: true })).error?.message).toBe("not_found");
    expect((await platform.client.rpc("admin_set_platform_admin", { p_user: "00000000-0000-0000-0000-000000000000", p_is_admin: true })).error?.message).toBe("not_found");
  });

  it("the flag still can't be written directly, even by a platform admin", async () => {
    await platform.client.from("profiles").update({ is_platform_admin: true }).eq("id", other.id);
    expect(await isAdmin(other.id)).toBe(false);
    await other.client.from("profiles").update({ is_platform_admin: true }).eq("id", other.id);
    expect(await isAdmin(other.id)).toBe(false);
  });

  it("the promoted user is a platform admin in the database's own check", async () => {
    expect((await platform.client.rpc("admin_set_platform_admin", { p_user: other.id, p_is_admin: true })).error).toBeNull();
    // A platform-admin-only RPC now works for them.
    const { error } = await other.client.rpc("admin_set_platform_admin", { p_user: target.id, p_is_admin: false });
    expect(error).toBeNull();
  });
});
