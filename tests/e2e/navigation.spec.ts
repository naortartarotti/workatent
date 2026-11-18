import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { admin, createAccount, createCandidate, createOrg, signIn } from "./support";

/**
 * UX simplification: navigation and lists. "Suggestions" is now "Matches"; Team left the sidebar (still a
 * Settings tab); Settings tabs are Organization, Team, Connectors, Compliance (privacy / audit / standing
 * reachable from Compliance and by URL); the bell is on every page; admin nav has "Cases" and "Fee rules";
 * the candidates filters apply on change (no Apply button). Local stack only.
 */
const tag = randomUUID().slice(0, 6);

const overflow = (page: Page) => page.evaluate(() => document.scrollingElement!.scrollWidth - window.innerWidth);

test("workspace sidebar, Settings tabs and the bell", async ({ page }) => {
  const acct = await createAccount("Nav Owner");
  const org = await createOrg(acct, `Nav Agency ${tag}`);
  await signIn(page, acct);
  const main = page.getByRole("navigation", { name: "Main" }).first();
  await expect(main.getByRole("link", { name: "Matches" })).toBeVisible();
  await expect(main.getByRole("link", { name: /Suggestions/ })).toHaveCount(0);
  await expect(main.getByRole("link", { name: "Team", exact: true })).toHaveCount(0);
  await expect(main.getByRole("link", { name: "Settings" })).toBeVisible();

  // The bell is on every workspace page, not just Home.
  for (const path of ["overview", "candidates", "jobs", "referrals", "commissions", "settings"]) {
    await page.goto(`/workspace/${org.slug}/${path}`);
    await expect(page.getByRole("button", { name: /^Activity/ }).first(), `bell on /${path}`).toBeVisible();
  }

  await page.goto(`/workspace/${org.slug}/settings`);
  const tabs = page.getByRole("navigation", { name: "Settings" });
  await expect(tabs.getByRole("link")).toHaveText(["Organization", "Team", "Connectors", "Compliance"]);
  // Privacy, audit and standing are reachable by URL and highlight the Compliance tab.
  for (const sub of ["privacy", "audit", "standing"]) {
    await page.goto(`/workspace/${org.slug}/settings/${sub}`);
    await expect(page.getByRole("navigation", { name: "Settings" }).getByRole("link", { name: "Compliance" }), `/settings/${sub}`).toHaveAttribute("aria-current", "page");
  }
  await page.goto(`/workspace/${org.slug}/settings/compliance`);
  for (const name of [/Privacy requests/, /Audit log/, /Network standing/]) {
    await expect(page.getByRole("main").getByRole("link", { name }).first()).toBeVisible();
  }
});

test("candidates filters apply on change; the list stacks at 375px without horizontal scroll", async ({ page }) => {
  const acct = await createAccount("Nav Lister");
  const org = await createOrg(acct, `Nav Lists ${tag}`);
  await createCandidate(acct, org.id, `Zora Active ${tag}`);
  const { error } = await acct.client.from("candidates").insert({ organization_id: org.id, owner_id: acct.id, created_by: acct.id, full_name: `Yuri Draft ${tag}`, status: "draft" });
  if (error) throw error;
  await signIn(page, acct);
  await page.goto(`/workspace/${org.slug}/candidates`);
  const list = page.getByRole("main");
  await expect(list).toContainText(`Zora Active ${tag}`);
  await expect(list).toContainText(`Yuri Draft ${tag}`);
  await expect(page.getByRole("button", { name: "Apply" })).toHaveCount(0);

  await page.getByLabel("Search candidates").fill("Zora");
  await expect(page).toHaveURL(/[?&]q=Zora/);
  await expect(list).toContainText(`Zora Active ${tag}`);
  await expect(list).not.toContainText(`Yuri Draft ${tag}`);
  await page.getByLabel("Search candidates").fill("");
  await expect(page).not.toHaveURL(/[?&]q=/);
  await page.getByLabel("Filter by status").selectOption("draft");
  await expect(page).toHaveURL(/[?&]status=draft/);
  await expect(list).toContainText(`Yuri Draft ${tag}`);
  await expect(list).not.toContainText(`Zora Active ${tag}`);

  await page.setViewportSize({ width: 375, height: 800 });
  for (const path of ["candidates", "jobs", "referrals", "commissions", "notifications"]) {
    await page.goto(`/workspace/${org.slug}/${path}`);
    await page.waitForLoadState("networkidle");
    expect.soft(await overflow(page), `/${path} at 375px`).toBeLessThanOrEqual(1);
  }
});

test("admin navigation: Cases (tabs) replaces the three queues; Commission rules is Fee rules", async ({ page }) => {
  const ops = await createAccount("Nav Ops", { platformAdmin: true });
  await signIn(page, ops, /^((?!sign-in).)*$/);
  await page.goto("/admin");
  const nav = page.getByRole("navigation", { name: "Admin navigation" }).first();
  await expect(nav.getByRole("link", { name: /^Cases/ })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Fee rules" })).toBeVisible();
  for (const gone of [/Payment evidence/, /^Disputes/, /Hire reports/, /Commission rules/]) {
    await expect(nav.getByRole("link", { name: gone })).toHaveCount(0);
  }
  await nav.getByRole("link", { name: /^Cases/ }).click();
  await expect(page.getByRole("heading", { name: "Cases", level: 1 })).toBeVisible();
  const tabs = page.getByRole("navigation", { name: "Case queues" });
  await expect(tabs.getByRole("link")).toHaveText([/Payment evidence/, /Disputes/, /Hire reports/]);
  expect((await admin().from("profiles").select("is_platform_admin").eq("id", ops.id).single()).data!.is_platform_admin).toBe(true);
});
