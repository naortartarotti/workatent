import { expect, test } from "@playwright/test";
import { admin, createAccount, createOrg, signIn } from "./support";

const shots = process.env.E2E_SHOTS_DIR;
const snap = async (page: import("@playwright/test").Page, name: string) => {
  if (shots) await page.screenshot({ path: `${shots}/${name}.png`, fullPage: true });
};

// UX simplification: onboarding is ONE screen. Organization name + country, the workspace URL and currency
// derived on one line behind "Edit", the Network Rules with both statements, and the acceptance button
// itself creates the organization. No stepper, no profile step, no review step. The Rules locale is
// covered in network-rules-qa.spec.ts.
test("new users set up a workspace on the one-screen onboarding", async ({ page }) => {
  const taken = await createAccount("Taken Slug Owner");
  const takenOrg = await createOrg(taken, "Taken Workspace");
  const user = await createAccount("Sam Rivera", { acceptRules: false });
  await signIn(page, user, /\/onboarding/);
  const create = page.getByRole("button", { name: "Create organization" });

  await expect(page.getByRole("heading", { name: "Welcome, Sam! Set up your organization" })).toBeVisible();
  // One screen: no stepper, no Continue, no profile or review step.
  await expect(page.getByText(/Step \d of \d/)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Continue" })).toHaveCount(0);
  await expect(page.getByLabel("Headline")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Ready to go?" })).toHaveCount(0);
  // The URL and currency are derived, behind "Edit".
  await expect(page.getByLabel("Workspace URL")).toHaveCount(0);
  await expect(page.getByLabel("Default currency")).toHaveCount(0);

  // One combined statement (personal + on behalf of the org) in a single box; the create button waits for it.
  // Both acceptances are still recorded (checked in the DB at the end).
  const boxes = page.getByRole("checkbox");
  await expect(boxes).toHaveCount(1);
  const both = page.getByRole("checkbox", { name: /accept them personally and on behalf of your organization/ });
  await expect(both).not.toBeChecked();
  await expect(create).toBeDisabled();
  await expect(page.getByText("Tick the box to continue.")).toBeVisible();
  await expect(page.getByRole("link", { name: /Network Rules/ })).toHaveAttribute("href", /^\/network-rules/);
  await both.check();
  await expect(create).toBeEnabled();

  const name = `Rivera Talent ${Date.now().toString(36)}`;
  await page.getByLabel("Organization name").fill(name);
  // The org statement names the organization being created.
  await expect(page.getByRole("checkbox", { name: new RegExp(`personally and on behalf of ${name}`) })).toBeChecked();
  await expect(page.getByText(/Workspace URL: workatent\.app\/workspace\/rivera-talent-/)).toBeVisible();

  // Country is a combobox; the currency follows it.
  await page.getByRole("combobox", { name: "Country" }).click();
  await page.getByRole("textbox", { name: "Search…" }).fill("Canada");
  await page.getByRole("option", { name: "Canada", exact: true }).click();
  await expect(page.getByText(/Currency: CAD/)).toBeVisible();
  await snap(page, "1-one-screen");

  // "Edit" opens the derived fields.
  await page.getByRole("button", { name: "Edit" }).click();
  await expect(page.getByLabel("Workspace URL")).toHaveValue(/^rivera-talent-/);
  await expect(page.getByLabel("Default currency")).toHaveValue("CAD");

  // Client-side validation: nothing is created without a name.
  await page.getByLabel("Organization name").fill("");
  await create.click();
  await expect(page.getByText("Enter your organization name")).toBeVisible();
  await expect(page.getByLabel("Organization name")).toBeFocused();
  // QA-UX-E2E-02 fix: no URL-format error for a URL the user never edited.
  await expect(page.getByText(/3–48 characters/)).toHaveCount(0);
  expect((await admin().from("organization_memberships").select("organization_id").eq("user_id", user.id)).data).toHaveLength(0);
  await page.getByLabel("Organization name").fill(name);
  // The field's error clears as soon as it is edited.
  await expect(page.getByText("Enter your organization name")).toHaveCount(0);
  // The URL still follows the name (it was never edited by hand).
  await expect(page.getByLabel("Workspace URL")).toHaveValue(/^rivera-talent-/);

  // A URL the server will refuse, and a currency override.
  await page.getByLabel("Workspace URL").fill(takenOrg.slug);
  await page.getByLabel("Default currency").selectOption("USD");
  await create.click();
  await expect(page.getByText(/workspace URL is taken/).first()).toBeVisible();
  await expect(page.getByLabel("Organization name")).toHaveValue(name);
  // Editing an unrelated field keeps the URL error; editing the URL clears it.
  await page.getByLabel("Organization name").fill(`${name} `);
  await page.getByLabel("Organization name").fill(name);
  await expect(page.getByText(/workspace URL is taken/).first()).toBeVisible();
  // Nothing was created, and the acceptance is kept for the same version: the boxes stay ticked.
  expect((await admin().from("organizations").select("id").eq("name", name)).data).toHaveLength(0);
  await expect(boxes.nth(0)).toBeChecked();

  await page.setViewportSize({ width: 375, height: 844 });
  await snap(page, "2-one-screen-mobile");
  const over = await page.evaluate(() => document.scrollingElement!.scrollWidth - window.innerWidth);
  expect(over, "onboarding scrolls horizontally at 375px").toBeLessThanOrEqual(1);
  await page.setViewportSize({ width: 1280, height: 720 });

  const slug = `rivera-${Date.now().toString(36)}`;
  await page.getByLabel("Workspace URL").fill(slug);
  await expect(page.getByText(/workspace URL is taken/)).toHaveCount(0);
  await create.click();
  await page.waitForURL(`**/workspace/${slug}/overview`);

  const db = admin();
  const { data: org } = await db.from("organizations").select("id, kind, default_currency, name, country").eq("slug", slug).single();
  expect(org).toMatchObject({ kind: "agency", default_currency: "USD", name, country: "CA" });
  const { data: oa } = await db.from("network_rules_org_acceptances").select("accepted_by").eq("organization_id", org!.id);
  expect(oa).toEqual([{ accepted_by: user.id }]);
  const { data: ma } = await db.from("network_rules_member_acceptances").select("locale").eq("user_id", user.id);
  expect(ma).toEqual([{ locale: "en" }]);
  // No profile step any more: onboarding writes nothing to the recruiter profile except the onboarded mark.
  const { data: profile } = await db.from("profiles").select("headline, onboarded_at").eq("id", user.id).single();
  expect(profile!.headline ?? null).toBeNull();
  expect(profile!.onboarded_at).toBeTruthy();
});
