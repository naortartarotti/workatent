import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { addTags, admin, createAccount, signIn, type Account } from "./support";

/**
 * UX simplification, main journey through the shortest path (owner validated by hand; locked in here):
 *   one-screen onboarding → a candidate with only a name → "Save & turn on matching" with the authorization
 *   → the org's first job (blank terms) → the second job with the terms prefilled from the first and
 *   collapsed to a summary (attestation never pre-ticked). Plus: an imported PDF is attached as a document.
 * Local stack only (playwright.config.ts asserts it).
 */
test.describe.configure({ mode: "serial" });

const tag = randomUUID().slice(0, 6);
let user: Account;
let slug: string;

test.beforeAll(async () => {
  user = await createAccount("Lina Simple", { acceptRules: false });
});

test("one-screen onboarding creates the organization from the acceptance button", async ({ page }) => {
  await signIn(page, user, /\/onboarding/);
  await page.getByLabel("Organization name").fill(`Simple Path ${tag}`);
  await page.getByRole("combobox", { name: "Country" }).click();
  await page.getByRole("textbox", { name: "Search…" }).fill("Canada");
  await page.getByRole("option", { name: "Canada", exact: true }).click();
  await expect(page.getByText(/Currency: CAD/)).toBeVisible();
  slug = `simple-path-${tag}`;
  await expect(page.getByText(`Workspace URL: workatent.app/workspace/${slug}`, { exact: false })).toBeVisible();
  await page.getByRole("checkbox", { name: /accept them personally and on behalf of Simple Path/ }).check();
  await page.getByRole("button", { name: "Create organization" }).click();
  await page.waitForURL(`**/workspace/${slug}/overview`);
  const { data: org } = await admin().from("organizations").select("default_currency, country").eq("slug", slug).single();
  expect(org).toEqual({ default_currency: "CAD", country: "CA" });
});

test("a candidate with only a name, saved with the authorization: matching is on", async ({ page }) => {
  await signIn(page, user);
  await page.goto(`/workspace/${slug}/candidates/new`);
  // Import-first: the resume import leads; below it only the name and "Fill in manually".
  await expect(page.getByRole("heading", { name: "Start from a resume" })).toBeVisible();
  await expect(page.getByLabel("Full name")).toBeVisible();
  await expect(page.getByLabel("Email")).toBeHidden(); // other groups collapsed, still in the form
  await expect(page.getByRole("button", { name: "Save & turn on matching" })).toHaveCount(0);
  // Source chips and the top-level legal-basis field are gone.
  await expect(page.getByRole("radio", { name: /Referral|LinkedIn|Manual/ })).toHaveCount(0);
  await expect(page.locator("#legalBasis")).toHaveCount(0);

  const name = `Ines Only-Name ${tag}`;
  await page.getByLabel("Full name").fill(name);
  await page.getByRole("button", { name: "Fill in manually" }).click();
  const activate = page.getByRole("button", { name: "Save & turn on matching" });
  await expect(activate).toBeVisible();

  // Turning matching on without the evidence is refused, opens the block and creates nothing.
  await activate.click();
  await expect(page.locator("#consentEvidence")).toBeVisible();
  await expect(page.locator("#consentEvidence-error")).toBeVisible();
  expect((await admin().from("candidates").select("id").eq("full_name", name)).data).toHaveLength(0);

  await page.locator("#consentEvidence").fill("Agreed by phone on 2026-11-17 to be presented for platform roles.");
  await activate.click();
  await page.waitForURL(/\/candidates\/[0-9a-f-]{36}\?created=1&matching=1/);
  await expect(page.getByText("Candidate saved. Matching is on.")).toBeVisible();
  const id = page.url().match(/candidates\/([0-9a-f-]{36})/)![1];
  const db = admin();
  const { data: c } = await db.from("candidates").select("status, full_name, source").eq("id", id).single();
  expect(c).toEqual({ status: "active_for_matching", full_name: name, source: "manual" });
  const { data: k } = await db.from("candidate_consents").select("kind, evidence, legal_basis").eq("candidate_id", id);
  expect(k).toEqual([{ kind: "processing", evidence: "Agreed by phone on 2026-11-17 to be presented for platform roles.", legal_basis: "consent" }]);
});

test("plain save with only a name: the candidate is a draft and nothing else is recorded", async ({ page }) => {
  await signIn(page, user);
  await page.goto(`/workspace/${slug}/candidates/new`);
  const name = `Omar Draft ${tag}`;
  await page.getByLabel("Full name").fill(name);
  await page.getByRole("button", { name: "Save candidate" }).click();
  await page.waitForURL(/\/candidates\/[0-9a-f-]{36}\?created=1$/);
  const id = page.url().match(/candidates\/([0-9a-f-]{36})/)![1];
  expect((await admin().from("candidates").select("status").eq("id", id).single()).data).toEqual({ status: "draft" });
  expect((await admin().from("candidate_consents").select("id").eq("candidate_id", id)).data).toHaveLength(0);
});

test("an imported PDF resume is attached to the new candidate as a document", async ({ page }) => {
  await signIn(page, user);
  await page.goto(`/workspace/${slug}/candidates/new`);
  const name = `Pia Import ${tag}`;
  await page.locator('input[type="file"]').first().setInputFiles({ name: "pia-resume.pdf", mimeType: "application/pdf", buffer: pdfWithText(`${name}\npia.${tag}@example.com\nSkills: TypeScript, React, PostgreSQL`) });
  await page.getByRole("button", { name: "Fill the profile" }).click();
  await expect(page.getByRole("button", { name: "Use another resume" })).toBeVisible({ timeout: 30_000 });
  await page.getByLabel("Full name").fill(name);
  await page.getByRole("button", { name: "Save candidate" }).click();
  await page.waitForURL(/\/candidates\/[0-9a-f-]{36}\?created=1/);
  expect(page.url()).not.toContain("resume=failed");
  const id = page.url().match(/candidates\/([0-9a-f-]{36})/)![1];
  const { data: docs } = await admin().from("candidate_documents").select("file_name, mime_type").eq("candidate_id", id);
  expect(docs).toEqual([{ file_name: "pia-resume.pdf", mime_type: "application/pdf" }]);
});

test("the first job publishes blank terms; the second job starts from them, collapsed, attestation unticked", async ({ page }) => {
  await signIn(page, user);
  const { data: org } = await admin().from("organizations").select("id").eq("slug", slug).single();
  const fill = async (title: string) => {
    await page.getByLabel("Job title").fill(title);
    await page.getByLabel(/Hiring client/).fill("Northwind Health");
    await addTags(page, "#requiredSkills", ["typescript", "react"]);
    await page.locator("#description").fill("Build clinical scheduling tools for hospitals.");
  };

  await page.goto(`/workspace/${slug}/jobs/new`);
  const first = `Simple First ${tag}`;
  await fill(first);
  const card = page.locator("#terms");
  await expect(card).toContainText("Not published yet");
  await expect(card.getByRole("button", { name: "Edit terms" })).toHaveCount(0);
  await page.locator("#feeRate").fill("18");
  await page.getByLabel("Ownership window").selectOption("12");
  await page.getByRole("checkbox", { name: /We hold the fee agreement directly with the end client/ }).check();
  await page.getByRole("button", { name: "Publish job" }).click();
  await page.waitForURL(/\/jobs\/[0-9a-f-]{36}\?created=1/);

  await page.goto(`/workspace/${slug}/jobs/new`);
  await expect(card).toContainText("From your last published job. Check them before you publish.");
  await expect(card).toContainText(/18\s?%/);
  await expect(card).toContainText("12-month ownership");
  await expect(page.locator("#feeRate")).toBeHidden();
  const attest = page.getByRole("checkbox", { name: /We hold the fee agreement directly with the end client/ });
  await expect(attest).not.toBeChecked();
  const second = `Simple Second ${tag}`;
  await fill(second);
  // Without the attestation nothing is created, even with prefilled terms.
  await page.getByRole("button", { name: "Publish job" }).click();
  await expect(page.getByText("Confirm you hold the fee agreement with the end client").first()).toBeVisible();
  expect((await admin().from("jobs").select("id").eq("organization_id", org!.id).eq("title", second)).data).toHaveLength(0);
  await attest.check();
  await page.getByRole("button", { name: "Publish job" }).click();
  await page.waitForURL(/\/jobs\/[0-9a-f-]{36}\?created=1/);

  const terms = async (title: string) => {
    const { data: j } = await admin().from("jobs").select("id").eq("organization_id", org!.id).eq("title", title).single();
    const { data: v } = await admin().from("job_terms_versions").select("fee_basis, rate_bps, ownership_months, guarantee_days, payment_terms_days, direct_client_attested_by").eq("job_id", j!.id).single();
    return v;
  };
  const a = await terms(first), b = await terms(second);
  expect(a).toMatchObject({ fee_basis: "pct_base", rate_bps: 1800, ownership_months: 12, direct_client_attested_by: user.id });
  expect(b).toEqual(a);
});

/** A one-page PDF whose text pdf.js can read (standard Helvetica, plain text operators). */
function pdfWithText(text: string): Buffer {
  const lines = text.split("\n").map((l, i) => `BT /F1 12 Tf 72 ${720 - i * 18} Td (${l.replace(/[()\\]/g, "\\$&")}) Tj ET`).join("\n");
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${Buffer.byteLength(lines)} >>\nstream\n${lines}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objs.forEach((o, i) => {
    offsets.push(Buffer.byteLength(out));
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = Buffer.byteLength(out);
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offsets.map((n) => `${String(n).padStart(10, "0")} 00000 n \n`).join("")}`;
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out);
}
